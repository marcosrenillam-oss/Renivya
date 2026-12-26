"""Graba con voz neuronal (Kokoro, licencia Apache 2.0) el guion de scripts/audio-queue.mjs.

Uso: python scripts/tts.py <carpeta>
Lee <carpeta>/queue.json y <carpeta>/manifest.json (si existe). Solo graba lo nuevo o lo que
ha cambiado; cada parte del guion lleva su instante de inicio para resaltar el párrafo en la app.
Escribe <id>.<idioma>.<huella>.mp3 y actualiza manifest.json (solo con lo que sigue en el guion).
"""
import json
import os
import subprocess
import sys
import time

import numpy as np
from kokoro import KPipeline

SR = 24000
# Voces femeninas, cálidas y pausadas. Se pueden cambiar con VOZ_ES / VOZ_EN.
VOICES = {
    'es': ('e', os.environ.get('VOZ_ES_VOICE') or 'ef_dora'),
    'en': ('b', os.environ.get('VOZ_EN_VOICE') or 'bf_emma'),
}
SPEED = float(os.environ.get('VOZ_SPEED') or 0.96)
BUDGET = float(os.environ.get('TTS_BUDGET') or 1800)  # segundos de trabajo como mucho

folder = sys.argv[1] if len(sys.argv) > 1 else 'voz'
queue = json.load(open(os.path.join(folder, 'queue.json'), encoding='utf-8'))['items']
man_path = os.path.join(folder, 'manifest.json')
manifest = json.load(open(man_path, encoding='utf-8')) if os.path.exists(man_path) else {}
wanted = {item['key'] for item in queue}
pipes = {}
start = time.time()
made = 0
failed = 0


def to_np(audio):
    if audio is None:
        return None
    return audio.detach().cpu().numpy() if hasattr(audio, 'detach') else np.asarray(audio, dtype=np.float32)


def save():
    keep = {k: v for k, v in manifest.items() if k in wanted}
    with open(man_path, 'w', encoding='utf-8') as fh:
        json.dump(keep, fh, ensure_ascii=False, separators=(',', ':'))


for item in queue:
    key = item['key']
    old = manifest.get(key)
    if old and old.get('h') == item['h'] and os.path.exists(os.path.join(folder, old['f'])):
        continue
    if time.time() - start > BUDGET:
        print('[voz] tiempo agotado: el resto se graba en la siguiente vuelta')
        break
    try:
        lang, voice = VOICES[item['locale']]
        if lang not in pipes:
            pipes[lang] = KPipeline(lang_code=lang, repo_id='hexgrad/Kokoro-82M')
        pipe = pipes[lang]
        chunks, parts, t = [], [], 0.0
        for seg in item['segments']:
            parts.append({'t': round(t, 2), 'p': seg.get('para'), 'l': seg['label']})
            for result in pipe(seg['text'], voice=voice, speed=SPEED):
                audio = to_np(result.audio if hasattr(result, 'audio') else result[2])
                if audio is None or not len(audio):
                    continue
                chunks.append(audio.astype(np.float32))
                t += len(audio) / SR
            silence = np.zeros(int(SR * seg.get('pause', 400) / 1000), dtype=np.float32)
            chunks.append(silence)
            t += len(silence) / SR
        if not chunks:
            continue
        pcm = np.concatenate(chunks)
        peak = float(np.max(np.abs(pcm))) or 1.0
        pcm = pcm * min(1.0, 0.92 / peak)
        name = f"{item['id']}.{item['locale']}.{item['h']}.mp3"
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'pipe:0',
             '-af', 'loudnorm=I=-18:TP=-1.5:LRA=11', '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '48k',
             os.path.join(folder, name)],
            input=pcm.tobytes(), check=True,
        )
        manifest[key] = {'h': item['h'], 'f': name, 'd': round(t, 1), 's': parts}
        made += 1
        print(f"[voz] {key}: {t:.0f} s · {item['title'][:70]}")
        save()
    except Exception as error:  # una noticia que falle no detiene las demás
        failed += 1
        print(f'[voz] no se pudo grabar {key}: {error}')

save()
print(f'[voz] {made} grabaciones nuevas en {time.time() - start:.0f} s; {len([k for k in manifest if k in wanted])} disponibles')
if failed and not made:
    sys.exit(1)
