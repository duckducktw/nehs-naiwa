import re

SRC = '/home/user/Data/Dev/cf/nehs-naiwa/index.html'
s = open(SRC, encoding='utf-8').read()

def R(a, b, cnt=1):
    global s
    assert s.count(a) >= 1, 'MISS: ' + a[:80]
    s = s.replace(a, b) if cnt == 0 else s.replace(a, b, cnt)

R('<title>國立新竹高級商業職業學校（非官方奶龍風重製）</title>', '<title>國立新竹科學園區實驗高級中等學校（非官方奶龍風重製）</title>')
R('<b>國立新竹高級商業職業學校</b><small>奶龍大學 · 新商分校（重生版）</small>',
  '<b>國立新竹科學園區實驗高級中等學校</b><small>奶龍大學 · 實中分校（重生版）</small>')
R('重生回到國三那年，<br>我含淚填下了新商', '重生回到國三那年，<br>我含淚填下了實中')
R('前世我錯過了新商，<em>這一世，我要親手結算出我的未來</em>',
  '前世我錯過了實中，<em>這一世，我要親手實驗出我的未來</em>')

s = s.replace('https://www.hccvs.hc.edu.tw', 'https://www.nehs.hc.edu.tw')

# 統計
R('<b>6</b><span>教學單位</span><small>六個科別排排站，奶龍數到第四個就放棄</small>',
  '<b>5</b><span>部別</span><small>高中、國中、雙語、國小、幼兒園，奶龍五歲就被送進來</small>')
R('<b>11</b><span>行政單位</span><small>十一位長老鎮守新商，蓋章蓋到手斷</small>',
  '<b>10</b><span>行政單位</span><small>十位長老鎮守實中，公文跑一趟等於取經</small>')
R('<b id="st-age">86</b><span>週年</span><small>民國29年創校，奶龍的曾祖父都還沒出生</small>',
  '<b id="st-age">43</b><span>週年</span><small>1983 年創校，那年實驗室比學生還多</small>')
R('new Date().getFullYear()-1940', 'new Date().getFullYear()-1983')

# 頁尾
R('<h5>國立新竹高級商業職業學校</h5><p style="margin:0;font-size:14px;line-height:1.9">300193 新竹市學府路128號<br>電話：(03)5722150',
  '<h5>國立新竹科學園區實驗高級中等學校</h5><p style="margin:0;font-size:14px;line-height:1.9">300094 新竹市介壽路300號<br>電話：(03)5777011')

# 站台常數：實中沒有 publish_page，改用 ?page_id=
R("const H='https://www.nehs.hc.edu.tw', P=H+'/ischool/publish_page/';",
  "const H='https://www.nehs.hc.edu.tw', P=H+'/?page_id=';")

def repl_line(marker, new, end='\n'):
    global s
    i = s.index(marker); j = s.index(end, i)
    s = s[:i] + new + s[j:]

repl_line('const ADMIN=[', "const ADMIN=[L('校長室',P+'67'),L('教務處',P+'88'),L('學務處',P+'91'),L('總務處',P+'41'),L('輔導室',P+'375'),L('圖書館',P+'81'),L('人事室',P+'69'),L('主計室',P+'79'),L('資訊室',P+'26'),L('健康中心',P+'2215')];")
repl_line('const TEACH=[', "const TEACH=[L('雙語部','https://ibsh.nehs.hc.edu.tw/'),L('國小部','https://elem.nehs.hc.edu.tw/'),L('幼兒園','https://kd.nehs.hc.edu.tw/'),L('英文資訊','https://engweb.nehs.hc.edu.tw/')];")
repl_line('const OTHER=[', "const OTHER=[L('實中概況',P+'20353'),L('實中簡史',P+'385'),L('設校宗旨',P+'387'),L('師生概況',P+'389'),L('實中地圖',P+'391'),L('實中園地',H+'/?p=12553')];")
i = s.index('const QUICK=['); j = s.index('\n', s.index("['技能檢定'"))
s = s[:i] + """const QUICK=[
 ['公告訊息',H+'/?cat=8','/img/nl0.webp?v=2','全校最新消息'],
 ['榮譽榜',H+'/?cat=4','/img/nl1.webp?v=2','競賽與升學'],
 ['學生活動',H+'/?cat=6','/img/nl2.webp?v=2','社團與營隊'],
 ['招生資訊',H+'/?cat=5','/img/nl3.webp?v=2','入學與轉學'],
 ['校務行政',H+'/?cat=1','/img/nl4.webp?v=2','法規與公告'],
 ['教師相關',H+'/?cat=7','/img/nl5.webp?v=2','研習與徵才'],
 ['實中園地',H+'/?p=12553','/img/nl6.webp?v=2','86~115 年刊物'],
 ['實中地圖',P+'391','/img/nl7.webp?v=2','校園位置']];""" + s[j:]
i = s.index('const LINKS=['); j = s.index('const FTABS=[')
s = s[:i] + """const LINKS=[
 ['學生與家長',[L('招生資訊',H+'/?cat=5'),L('學生活動',H+'/?cat=6'),L('實中園地',H+'/?p=12553'),L('學生手冊',P+'20353')]],
 ['行政與教師',[L('校務行政',H+'/?cat=1'),L('教師相關',H+'/?cat=7'),L('人事室',P+'69'),L('主計室',P+'79')]],
 ['校園宣導',[L('性別平等教育網','https://www.gender.edu.tw/'),L('友善校園學生事務與輔導工作資訊網','https://friendlycampus.k12ea.gov.tw/Portal'),L('人權兩公約宣導','https://www.humanrights.moj.gov.tw/'),L('品德教育資源網','https://ce.naer.edu.tw/')]],
 ['政府與其他資訊',[L('教育部','https://www.edu.tw/'),L('國民及學前教育署','https://www.k12ea.gov.tw/ap/index.aspx'),L('新竹科學園區管理局','https://www.sipa.gov.tw/'),L('新竹市政府','https://www.hccg.gov.tw/'),L('全國法規資料庫','https://law.moj.gov.tw/index.aspx'),L('我的E政府','https://www.gov.tw/')]]];
""" + s[j:]
repl_line('const FTABS=[', "const FTABS=[['公告訊息','8'],['榮譽榜','4'],['學生活動','6'],['招生資訊','5']];")
repl_line('const NTABS=[', "const NTABS=[['公告訊息','8'],['榮譽榜','4'],['學生活動','6'],['招生資訊','5'],['校務行政','1'],['教師相關','7']];")

# CTA
R('href="https://www.nehs.hc.edu.tw/ischool/publish_page/213/" target="_blank" rel="noopener">入學資訊',
  'href="https://www.nehs.hc.edu.tw/?cat=5" target="_blank" rel="noopener">入學資訊', 0)
R('href="https://www.nehs.hc.edu.tw/ischool/widget/main_menu/show.php?id=1632" target="_blank" rel="noopener">行事曆',
  'href="https://www.nehs.hc.edu.tw/?cat=1" target="_blank" rel="noopener">行事曆', 0)
R('href="https://www.facebook.com/hccvs.hccvs"', 'href="https://www.facebook.com/nehs.hc"', 0)
R('href="https://www.nehs.hc.edu.tw/english?cid=8592"', 'href="https://engweb.nehs.hc.edu.tw/"', 0)

# 奶龍語錄：實中梗
R("'會計分錄的紅筆，是我前世的愛人'", "'實驗記錄本的紅筆，是我前世的愛人'")
R("'我不懂資產負債表，但我懂你'", "'我不懂滴定終點，但我懂你'")
R("'統測倒數？奶龍只會倒立'", "'學測倒數？奶龍只會倒立'")
R("'恭喜你，刷到了新商奶龍，八十年才出一次'", "'恭喜你，刷到了實中奶龍，四十年才出一次'")

s = s.replace('新商', '實中')
s = s.replace('hccvs-naiwa-ok', 'nehs-naiwa-ok')
assert '新商' not in s and 'hccvs' not in s.lower()
open(SRC, 'w', encoding='utf-8').write(s)
print('source ok', len(s))
