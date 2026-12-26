"""Validate one daily pair and extend the independent video calendar."""
import argparse
import datetime
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

from check_motion import check_motion

BASE = Path(__file__).resolve().parents[1] / 'docs' / 'douyin'
MEDIA = BASE.parents[1] / 'video-parts'
INDEX = BASE / 'index.json'
MODELS = ('AM60', 'AM30')
PART_BYTES = 12 * 1024 * 1024
START_60 = '2026-12-27'
FPS, FRAMES = 60, 3600
MIN_VIDEO_BITRATE, MAX_VIDEO_BITRATE = 15_000_000, 20_000_000


def require(ok, message):
    if not ok:
        raise ValueError(message)


def date_key(value):
    require(isinstance(value, str) and datetime.date.fromisoformat(value).isoformat() == value, '日期格式应为 YYYY-MM-DD')
    return value


def inspect_file(path):
    result = subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', str(path)])
    return json.loads(result)


def validate_copy(v):
    title = v.get('title')
    require(isinstance(title, str) and title.strip() and len(title.splitlines()) == 1 and '#' not in title, '请提供不含话题的一行标题')
    require('caption' not in v, '请将发布内容放在标题和话题中')
    tags = v.get('tags')
    require(isinstance(tags, list) and tags and all(isinstance(t, str) and re.fullmatch(r'#[^#\s]+', t) for t in tags), '请给每个话题加 #，用数组保存')
    require(len(set(tags)) == len(tags), '话题重复')
    content = ' '.join([v['title'], *tags])
    require(not any(m in content.upper() for m in MODELS if m != v['model']), '标题或话题中出现其他型号')


def check_timing(mp4, stream):
    require(Fraction(stream['avg_frame_rate']) == FPS and Fraction(stream['r_frame_rate']) == FPS,
            f'{mp4.name} 请使用每秒 60 帧的固定帧率')
    packets = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts,duration',
        '-of', 'json', str(mp4)]))['packets']
    step = Fraction(1, FPS) / Fraction(stream['time_base'])
    # H.264 B-frames are stored in decoding order. Check actual display order.
    pts = sorted(int(pkt['pts']) for pkt in packets)
    require(len(pts) == FRAMES and int(stream.get('nb_frames', len(pts))) == FRAMES,
            f'{mp4.name} 需有 3600 帧画面')
    require(all(t == i * step for i, t in enumerate(pts)) and
            all(int(pkt['duration']) == step for pkt in packets),
            f'{mp4.name} 请检查显示时间戳，画面每 1/60 秒应有且仅有一帧')


def valid_rate(value):
    return type(value) is int and MIN_VIDEO_BITRATE <= value <= MAX_VIDEO_BITRATE


def media_info(mp4, image, *, high_quality=True, smooth=True):
    data, poster = mp4.read_bytes(), image.read_bytes()
    info = inspect_file(mp4)
    require(data[4:8] == b'ftyp' and 0 < data.find(b'moov') < data.find(b'mdat'), '导出时请开启 MP4 faststart')
    streams = info['streams']
    vs = [s for s in streams if s['codec_type']=='video']
    audio = [s for s in streams if s['codec_type']=='audio']
    require(len(vs)==1 and vs[0]['codec_name']=='h264' and vs[0]['pix_fmt']=='yuv420p', '视频需为 H.264 yuv420p')
    if high_quality:
        rate = vs[0].get('bit_rate')
        require(str(rate).isdigit(), f'{mp4.name} 无法读取视频轨码率')
        if smooth:
            require(valid_rate(int(rate)), f'{mp4.name} 视频轨平均码率应为 15–20 Mbps，实际为 {rate} bps')
            check_timing(mp4, vs[0])
        else:
            require(int(rate) >= 8_000_000, '历史分片码率过低')
    require((vs[0]['width'],vs[0]['height']) == (1920,1080), '请导出 1920 × 1080 横屏')
    # A 1920 x 1080 frame without an aspect flag uses square pixels.
    require(vs[0].get('display_aspect_ratio') in (None,'N/A','16:9') and
            vs[0].get('sample_aspect_ratio') in (None,'N/A','1:1'), '显示比例应为 16:9')
    require(vs[0].get('field_order') in (None,'unknown','progressive'), '请使用逐行扫描')
    require(all(int(s.get('rotation',0))%360==0 for s in vs[0].get('side_data_list',[])), '画面不应带旋转标记')
    require(len(audio)==1 and audio[0]['codec_name']=='aac', '音轨需为 AAC')
    duration = float(info['format']['duration'])
    require(duration==60 and float(vs[0]['duration'])==60, '容器和视频轨均应恰好 60 秒')
    require(abs(float(audio[0]['duration'])-60)<0.05, '请检查音频是否铺满全片')
    cover = inspect_file(image)['streams'][0]
    require(poster[:2]==bytes.fromhex('FFD8') and cover['codec_name']=='mjpeg' and
            (cover['width'],cover['height'])==(1920,1080), '请提供一张 1920 × 1080 的 JPG 封面')
    subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-xerror','-i',str(image),'-f','null','-'],check=True)
    if smooth:
        require(check_motion(mp4) == FRAMES, f'{mp4.name} 完整解码后帧数不等于 3600')
    subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-xerror','-i',str(mp4),
                    *(['-map','0:a:0'] if smooth else []),'-f','null','-'],check=True)
    result = dict(duration=int(duration), width=vs[0]["width"], height=vs[0]["height"], bytes=len(data),
                  sha256=hashlib.sha256(data).hexdigest(), posterSha256=hashlib.sha256(poster).hexdigest())
    if high_quality:
        result['videoBitrate'] = int(rate)
    if smooth:
        result.update(fps=FPS, frames=FRAMES, storage='repository')
    return result


def part_name(model, number):
    return f'{model.lower()}.mp4.part{number:02d}'


def check_parts(v, smooth):
    if smooth:
        require((v.get('fps'), v.get('frames'), v.get('storage')) == (FPS, FRAMES, 'repository')
                and valid_rate(v.get('videoBitrate')), '请检查索引中的帧率、帧数、分片位置和视频码率')
    else:
        require(type(v.get('videoBitrate')) is int and v['videoBitrate'] >= 8_000_000, '历史分片码率过低')
    parts = v['parts']
    require(isinstance(parts, list) and parts and type(v['bytes']) is int, '分片清单或成片大小无效')
    require(len(parts) == (v['bytes'] + PART_BYTES - 1) // PART_BYTES, '分片数量与成片大小不符')
    for i, part in enumerate(parts):
        require(isinstance(part, dict) and type(part.get('bytes')) is int
                and part['bytes'] == min(PART_BYTES, v['bytes'] - i * PART_BYTES), '分片大小不符合 12 MiB 规则')
        require(isinstance(part.get('sha256'), str) and re.fullmatch('[a-f0-9]{64}', part['sha256']),
                '分片 SHA-256 格式无效')


def pack_video(folder, model, stage):
    mp4 = folder / (model.lower() + '.mp4')
    result = media_info(mp4, mp4.with_suffix('.jpg'))
    parts, digest = [], hashlib.sha256()
    with mp4.open('rb') as src:
        while chunk := src.read(PART_BYTES):
            path = stage / part_name(model, len(parts) + 1)
            path.write_bytes(chunk)
            digest.update(chunk)
            parts.append({'bytes': len(chunk), 'sha256': hashlib.sha256(chunk).hexdigest()})
    require(digest.hexdigest() == result['sha256'], f'{mp4.name} 在打包期间发生变化')
    return dict(result, parts=parts)


def verify_video(folder, v):
    model = v['model']
    image = folder / (model.lower() + '.jpg')
    if 'parts' not in v:  # Existing monolithic releases keep their original validation rules.
        info = media_info(image.with_suffix('.mp4'), image, high_quality=False, smooth=False)
    else:
        smooth = v.get('storage') == 'repository'
        parts_folder = MEDIA / folder.name if smooth else folder
        with TemporaryDirectory() as temp:
            joined = Path(temp) / (model.lower() + '.mp4')
            digest = hashlib.sha256()
            with joined.open('wb') as dst:
                for number, part in enumerate(v['parts'], 1):
                    path = parts_folder / part_name(model, number)
                    require(path.is_file() and path.stat().st_size == part['bytes'], f'{path.name} 缺失或大小不符')
                    chunk = path.read_bytes()
                    require(hashlib.sha256(chunk).hexdigest() == part['sha256'], f'{path.name} 校验失败')
                    dst.write(chunk)
                    digest.update(chunk)
            require(joined.stat().st_size == v['bytes'] and digest.hexdigest() == v['sha256'],
                    f'{model} 拼接后与索引不一致')
            info = media_info(joined, image, smooth=smooth)
    require(all(v.get(k) == x for k, x in info.items()), f'{model} 索引与媒体文件不一致')


def calendar(rows):
    require(isinstance(rows,list), '索引应为数组')
    days = [date_key(d['date']) for d in rows]
    require(days==sorted(set(days),reverse=True),'日期重复或未按倒序排列')
    known=set()
    for d in rows:
        require([v['model'] for v in d['items']]==list(MODELS),'一天应有 AM60、AM30 各一条')
        require(d['items'][0]['posterSha256']!=d['items'][1]['posterSha256'], '两个型号应分别配封面')
        for v in d['items']:
            validate_copy(v)
            require(v['sha256'] not in known, '与历史视频相同，请勿重复发布')
            known.add(v['sha256'])
            require(all(re.fullmatch('[a-f0-9]{64}', v[key]) for key in ('sha256','posterSha256')), '校验值无效')
            require((v['duration'],v['width'],v['height'])==(60,1920,1080) and v['bytes']>0, '日期内成片格式不符')
            smooth = d['date'] >= START_60 or 'fps' in v or 'storage' in v
            require(not smooth or 'parts' in v, '60 帧版本缺少分片清单')
            if 'parts' in v:
                check_parts(v, smooth)


def part_files(row):
    if not row:
        return set()
    return {part_name(item['model'], i) for item in row['items'] if item.get('storage') == 'repository'
            for i in range(1, len(item.get('parts', [])) + 1)}


def install(stage, folder, previous, row, result, initial):
    temp = stage / INDEX.name
    temp.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    new, old = part_files(row), part_files(previous)
    moved, installed = [], []
    backup = stage / 'backup'
    backup.mkdir()
    require((INDEX.read_bytes() if INDEX.exists() else None) == initial, '索引发生变化，请重新合并')
    try:
        # Replace only this pair. Obsolete trailing parts are retired together with the old manifest.
        for name in sorted(new | old):
            path = folder / name
            if path.exists():
                path.replace(backup / name)
                moved.append(name)
            if name in new:
                (stage / name).replace(path)
                installed.append(name)
        require((INDEX.read_bytes() if INDEX.exists() else None) == initial, '索引发生变化，请重新合并')
        temp.replace(INDEX)
    except BaseException:
        for name in installed:
            (folder / name).unlink(missing_ok=True)
        for name in moved:
            (backup / name).replace(folder / name)
        raise


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('day', help='YYYY-MM-DD, Asia/Shanghai')
    parser.add_argument('--copy',type=Path,help='Local JSON mapping each model to title and tags')
    parser.add_argument('--pack', action='store_true', help='Split high-bitrate masters into 12 MiB parts and update the calendar')
    args=parser.parse_args()
    day=date_key(args.day)
    initial=INDEX.read_bytes() if INDEX.exists() else None
    days=json.loads(initial) if initial is not None else []
    calendar(days)
    previous=next((d for d in days if d['date']==day), None)
    folder = BASE / day
    if not args.pack:
        require(not args.copy, '新增日期请同时指定 --copy 和 --pack')
        require(previous is not None, '索引未收录该日期')
        for v in previous['items']:
            verify_video(folder, v)
    else:
        if args.copy:
            require(previous is None, '日期已存在。若只更换成片，请单用 --pack')
            supplied = json.loads(args.copy.read_text('utf8'))
            require(set(supplied) == set(MODELS), '需要两款标题和话题')
            items = []
            for model in MODELS:
                require(set(supplied[model]) == {'title','tags'}, '请仅提供标题和话题')
                v = dict(supplied[model], model=model)
                validate_copy(v)
                items.append(v)
            day_data = {'date':day, 'items':items}
        else:
            require(previous is not None, '新增日期需提供 --copy')
            day_data = dict(previous, items=[v.copy() for v in previous['items']])
        with TemporaryDirectory(dir=BASE) as temp:
            stage = Path(temp)
            for v in day_data['items']:
                v.update(pack_video(folder, v['model'], stage))
            result = sorted([d for d in days if d['date'] != day] + [day_data],
                            key=lambda d:d['date'], reverse=True)
            calendar(result)
            destination = MEDIA / day
            destination.mkdir(parents=True, exist_ok=True)
            install(stage, destination, previous, day_data, result, initial)
    print('OK',day,'AM60 + AM30')


if __name__=='__main__':
    main()
