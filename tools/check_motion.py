"""Check decoded 60 fps footage for sustained duplicate-frame cadence."""
import subprocess
import warnings


def _cadence(diffs):
    # In one second, converting 25/30 fps by duplication leaves 35/30 tiny
    # transitions. Compare the two groups before looking at their spacing.
    levels = sorted(diffs)
    quiet, moving = levels[23], levels[44]
    if moving < 0.10 or quiet > min(0.20, moving / 3):
        return 0
    changes = [i for i, v in enumerate(diffs) if v > moving / 3]
    if not 21 <= len(changes) <= 32:
        return 0
    gaps = [b - a for a, b in zip(changes, changes[1:])]
    regular = sum(g in (2, 3) for g in gaps) / len(gaps)
    if regular >= 0.90 and moving >= 0.20 and quiet < min(0.12, moving / 6):
        return 2
    return int(regular >= 0.75)


def check_motion(path):
    """Return decoded frame count, rejecting sustained duplicates after FPS validation."""
    # Keep the original frame sequence. YDIF is mean absolute luma change
    # from the preceding frame. Area downsampling softens codec noise.
    vf = ('scale=320:180:flags=area,format=yuv420p,signalstats,'
          'metadata=mode=print:key=lavfi.signalstats.YDIF:file=-')
    data = subprocess.check_output([
        'ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-filter_threads', '2',
        '-threads', '3', '-i', str(path),
        '-map', '0:v:0', '-vf', vf, '-an', '-f', 'null', '-'
    ], text=True)
    diffs = [float(line.split('=')[1]) for line in data.splitlines()
             if line.startswith('lavfi.signalstats.YDIF=')]
    if len(diffs) < 60:
        raise ValueError(f'{path} 运动检测未取得完整的一秒画面')

    ranges = {1: [], 2: []}
    for start in range(0, len(diffs) - 59, 12):
        level = _cadence(diffs[start:start + 60])
        if not level:
            continue
        hits = ranges[level]
        if hits and start <= hits[-1][1]:
            hits[-1][1] = start + 60
        else:
            hits.append([start, start + 60])

    def times(hits):
        return '、'.join(f'{a / 60:.1f}–{b / 60:.1f} 秒' for a, b in hits)

    if ranges[2]:
        raise ValueError(f'{path} 在 {times(ranges[2])} 出现持续的隔帧重复，请用原生 60 帧素材或运动补帧')
    if ranges[1]:
        warnings.warn(f'{path} 在 {times(ranges[1])} 的运动节奏存疑，请手工核查')
    return len(diffs)
