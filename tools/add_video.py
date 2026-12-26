"""Validate one daily pair and extend the independent video calendar."""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
import re
import subprocess

BASE = Path(__file__).resolve().parents[1] / 'docs' / 'douyin'
INDEX = BASE / 'index.json'
MODELS = ('AM60', 'AM30')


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


def media_info(day, model):
    stem = BASE / date_key(day) / model.lower()
    mp4, image = stem.with_suffix('.mp4'), stem.with_suffix('.jpg')
    data, poster = mp4.read_bytes(), image.read_bytes()
    info = inspect_file(mp4)
    require(data[4:8] == b'ftyp' and 0 < data.find(b'moov') < data.find(b'mdat'), '导出时请开启 MP4 faststart')
    streams = info['streams']
    vs = [s for s in streams if s['codec_type']=='video']
    audio = [s for s in streams if s['codec_type']=='audio']
    require(len(vs)==1 and vs[0]['codec_name']=='h264' and vs[0]['pix_fmt']=='yuv420p', '视频需为 H.264 yuv420p')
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
    subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-xerror','-i',str(mp4),'-f','null','-'],check=True)
    return dict(duration=int(duration), width=vs[0]["width"], height=vs[0]["height"], bytes=len(data), sha256=hashlib.sha256(data).hexdigest(),
                posterSha256=hashlib.sha256(poster).hexdigest())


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


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('day', help='YYYY-MM-DD, Asia/Shanghai')
    parser.add_argument('--copy',type=Path,help='Local JSON mapping each model to title and tags')
    args=parser.parse_args()
    day=date_key(args.day)
    initial=INDEX.read_bytes() if INDEX.exists() else None
    days=json.loads(initial) if initial is not None else []
    calendar(days)
    previous=next((d for d in days if d['date']==day), None)
    if args.copy:
        require(previous is None, '日期已存在，不覆盖。去掉 --copy 可校验成片')
        supplied=json.loads(args.copy.read_text('utf8'))
        require(set(supplied)==set(MODELS),'需要两款标题和话题')
        day_data={'date':day,'items':[]}
        for model in MODELS:
            require(set(supplied[model])=={'title','tags'},'请仅提供标题和话题')
            v={k:supplied[model][k] for k in ('title','tags')}
            v['model']=model
            validate_copy(v)
            v.update(media_info(day, model))
            day_data['items'].append(v)
        result=sorted(days+[day_data],key=lambda d:d['date'],reverse=True)
        calendar(result)
        require((INDEX.read_bytes() if INDEX.exists() else None)==initial,'索引发生变化，请重新合并')
        temp=INDEX.with_suffix('.tmp')
        temp.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
        temp.replace(INDEX)
    else:
        require(previous is not None, '索引未收录该日期')
        for v in previous['items']:
            info=media_info(day,v['model'])
            require(all(v[k]==x for k,x in info.items()),'索引与媒体文件不一致')
    print('OK',day,'AM60 + AM30')


if __name__=='__main__':
    main()
