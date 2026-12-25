"""Validate the complete public archive and build shareable issue packs."""
import datetime as dt
import hashlib
import json
import pathlib

import struct
import sys
import zipfile
from urllib.parse import urlsplit

root = pathlib.Path(__file__).resolve().parents[1] / 'docs'
def check(test, desc):
    if not test:
        raise ValueError(desc)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def text_files(issue):
    out = {}
    x = issue['xhs']
    note = '\n\n'.join((x['title'], x['body'], ' '.join(x['tags'])))
    check(len(note) <= 1000, '小红书笔记超出字数限制')
    out['小红书文案.txt'] = note
    wx = issue.get('wechat')
    if wx:
        out['公众号文案.txt'] = wx['title'] + '\n\n' + wx['body']
    sources = []
    for i, n in enumerate(issue['news']):
        check(all(n.get(f) for f in ('title','summary','date','access','limits','links')), '新闻信息不完整')
        sources.extend([('主推' if not i else '备选') + ' · ' + n['title'], n['date'], n['summary'],
                        '开放范围　' + n['access'], '使用限制　' + n['limits']])
        for s in n['links']:
            u = urlsplit(s['url'])
            check(u.scheme == 'https' and u.hostname and not u.username and s['date'], '来源链接或日期有误')
            sources.append(s['name'] + ' · ' + s['date'] + '  ' + s['url'])
        sources.append('')
    out['选题与新闻来源.txt'] = '\n'.join(sources)
    if issue.get('artNotes'):
        out['配图说明.txt'] = issue['artNotes']
    return {k:v.encode('utf8') for k,v in out.items()}

def build():
    items, ids, primary = [], set(), set()
    for jf in sorted((root/'issues').glob('*.json')):
        raw = jf.read_bytes()
        issue = json.loads(raw)
        day = issue['date']
        dt.date.fromisoformat(day)
        uid = issue['id']
        check(jf.stem == uid and uid == day + ('-weekly' if issue['type']=='周报' else ''), '期号应与文件名、日期相符')
        check(uid not in ids, '期号重复')
        ids.add(uid)
        historical = uid in ('2026-12-16','2026-12-16-weekly')
        check(issue.get('wechat') or uid == '2026-12-16-weekly', '缺少公众号文章')
        check(issue['news'] and issue['xhs']['body'] and issue['headline'] and issue['summary'], '缺少正文')
        check(len(issue['images']) == 4, '应有 4 张图')
        key = issue['news'][0]['links'][0]['url'].split('?')[0].rstrip('/')
        check(key not in primary or issue.get('followUp'), '重复主来源，若有实质更新请写明 followUp')
        primary.add(key)
        content = text_files(issue)
        seen = set()
        for idx, entry in enumerate(issue['images']):
            name = '%02d.png' % (idx+1)
            check(entry['file']==name and entry['alt'] and entry['title'], '检查图片描述和次序')
            data = (root/'media'/uid/name).read_bytes()
            check(data[:8]==b'\x89PNG\r\n\x1a\n' and b'IEND' in data[-16:], 'PNG 无效')
            w,h = struct.unpack('>II',data[16:24])
            check(w>=960 and abs(w/h - (.75 if idx<3 else 2.35))<.012, '检查配图清晰度与比例')
            seen.add(digest(data))
            content[f'{idx+1:02d}-'+['小红书首图','小红书内页','小红书收藏图','公众号封面'][idx]+'.png'] = data
        check(len(seen)==4,'配图重复')
        if issue.get('compare'):
            check(len(issue['compare'])==2 and all(issue['compare']), '对照图说明应有两条')
            for src, name in [('hero.webp','05-对照原图.webp'),('after.webp','06-对照改图.webp')]:
                pic=(root/'media'/uid/src).read_bytes()
                check(pic[:4]==b'RIFF' and pic[8:12]==b'WEBP' and digest(pic) not in seen, '对照图无效或重复')
                seen.add(digest(pic))
                content[name]=pic
        if issue.get('audioTest'):
            check(not issue.get('compare'), '本期题图仅支持一种互动形式')
            for src, name in [('listen.mp4','05-小熊猫邮差听辨挑战.mp4'),('a.mp3','06-A版混音.mp3'),('b.mp3','07-B版混音.mp3')]:
                data = (root/'media'/uid/src).read_bytes()
                check(len(data)>1000 and digest(data) not in seen, '音视频文件无效或重复')
                check((data[4:8]==b'ftyp') if src.endswith('.mp4') else
                      (data[:3]==b'ID3' or data[0]==255), '音视频格式不匹配')
                content[name]=data
            check(content['06-A版混音.mp3']!=content['07-B版混音.mp3'], '两版声音相同')
            for src in ('a.wav','b.wav'):
                wav=(root/'media'/uid/src).read_bytes()
                check(wav[:4]==b'RIFF' and wav[8:12]==b'WAVE', 'WAV 无效')
        pack = root/'packs'/(uid+'.zip')
        pack.parent.mkdir(exist_ok=True)
        if not historical and '--check' not in sys.argv:
            temp = pack.with_suffix('.tmp')
            with zipfile.ZipFile(temp,'w') as z:
                for name, data in content.items():
                    info = zipfile.ZipInfo(name, (*dt.date.fromisoformat(day).timetuple()[:3], 7, 0, 0))
                    z.writestr(info,data)
            temp.replace(pack)
        with zipfile.ZipFile(pack) as z:
            check(z.testzip() is None, '压缩包损坏')
            for name, data in content.items():
                check(name in z.namelist() and ((historical and name.endswith('.txt')) or z.read(name)==data), '打包内容不一致 '+name)
        check(pack.stat().st_size < 25*1024*1024, '压缩包过大')
        meta={k:issue[k] for k in ('id','date','type','headline','summary','cutoff')}
        meta.update(topics=[n['title'] for n in issue['news']], keywords=[issue['xhs']['title'],*issue['xhs']['tags']],
                    size=pack.stat().st_size,version=digest(raw+pack.read_bytes())[:14])
        meta['previews'] = all((root/'media'/uid/f'0{i}.webp').exists() for i in range(1,5))
        items.append(meta)
        print('OK',uid, len(issue['news']),'条新闻', len(seen),'张图（含可选对照图）')
    check(items,'缺少日报数据')
    items.sort(key=lambda x:(x['date'],x['type']=='日报'),reverse=True)
    index = root/'index.json'
    result = (json.dumps(items,indent=2,ensure_ascii=False)+'\n').encode()
    if '--check' in sys.argv:
        check(index.read_bytes()==result,'请重新构建期号索引')
    else:
        tmp = index.with_suffix('.tmp')
        tmp.write_bytes(result)
        tmp.replace(index)
if __name__ == '__main__':
    build()
