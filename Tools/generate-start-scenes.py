"""Original, dependency-free SVG scenes for the shipped game launch identities.
No screenshots, external fonts, remote images, or runtime drawing dependencies.
Run from repository root. The approved Café WebP is maintained separately.
"""
from pathlib import Path
from html import escape
import math,re
OUT=Path('wwwroot/images/game-start');OUT.mkdir(parents=True,exist_ok=True)
COL=['#ea896a','#61b9ad','#ebbd58','#829dd0','#b08dc3','#94b974']
def rect(x,y,w,h,c,r=10):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'
def circle(x,y,r,c):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'
def path(d,c,stroke='none',sw=4):return f'<path d="{d}" fill="{c}" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'
def line(x,y,X,Y,c='#365568',w=5):return f'<path d="M{x} {y}L{X} {Y}" stroke="{c}" stroke-width="{w}" fill="none" stroke-linecap="round"/>'
def text(x,y,t,size=30,c='#365568'):return f'<text x="{x}" y="{y}" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="{size}" fill="{c}">{escape(str(t))}</text>'
def star(x,y,r,c):
 pts=[]
 for i in range(10):
  a=math.pi*i/5-math.pi/2;rr=r if i%2==0 else r*.44;pts.append(f'{x+math.cos(a)*rr:.1f},{y+math.sin(a)*rr:.1f}')
 return '<polygon points="'+' '.join(pts)+'" fill="'+c+'"/>'
def token(kind,x,y,s=1,c='#ea896a'):
 a=''
 if kind in ['cat','bear','monster','monkey','dog']:
  a=circle(50,50,34,c)+circle(20,25,15,c)+circle(80,25,15,c)
  if kind=='cat':a=path('M15 45L12 4L40 24M60 24L88 4L85 45',c)+circle(50,50,35,c)
  if kind=='monster':a=path('M20 45L15 6L40 25M60 25L85 6L80 45',c)+rect(10,25,80,65,c,25)
  a+=circle(37,48,5,'#334851')+circle(63,48,5,'#334851')+path('M36 66Q50 80 64 66','none','#334851',4)
  if kind=='dog':a+=path('M18 22Q-8 25 5 65L25 43M82 22Q108 25 95 65L75 43','#8b644f')
 elif kind=='fish':a=path('M25 50L0 22V78Z',c)+f'<ellipse cx="55" cy="50" rx="38" ry="26" fill="{c}"/>'+circle(77,44,4,'#334851')+path('M45 25L59 10L67 26',c)
 elif kind=='tree':a=rect(43,47,14,50,'#9b7353',3)+circle(50,35,33,c)+circle(22,49,20,c)+circle(78,49,20,c)
 elif kind=='flower':
  a=line(50,50,50,99,'#76a466',7)
  for angle in range(0,360,72):a+=circle(50+math.cos(math.radians(angle))*23,36+math.sin(math.radians(angle))*23,18,c)
  a+=circle(50,36,15,'#f4ca62')
 elif kind=='crown':a=path('M10 28L30 46L50 8L70 46L90 28L80 82H20Z',c)+rect(18,74,64,16,'#e2a244',4)
 elif kind=='car' or kind=='truck':
  a=rect(4,37,90,36,c,8)+rect(20,18,52,35,c,9)+rect(29,23,32,19,'#d8f1ed',3)+circle(24,76,13,'#365568')+circle(77,76,13,'#365568')
  if kind=='truck':a=rect(0,15,58,58,c,7)+rect(60,35,39,38,'#e5b85c',5)+rect(68,40,22,16,'#d8f1ed',3)+circle(22,78,13,'#365568')+circle(80,78,13,'#365568')
 elif kind=='robot':a=rect(15,22,70,60,c,12)+line(50,22,50,7)+circle(50,5,6,'#ebbd58')+rect(27,39,16,13,'#fff5dc',3)+rect(57,39,16,13,'#fff5dc',3)+line(34,65,66,65)
 elif kind=='rocket':a=path('M30 75Q15 35 50 4Q85 35 70 75Z',c)+circle(50,36,13,'#d6edef')+path('M30 56L10 88L32 78M70 56L90 88L68 78',c)+path('M38 78L50 100L62 78','#ebbd58')
 elif kind=='duck':a=f'<ellipse cx="47" cy="66" rx="39" ry="26" fill="{c}"/>'+circle(67,34,24,c)+path('M84 32L100 39L84 45','#e78b52')+circle(74,29,4,'#365568')
 elif kind=='ball':a=circle(50,50,44,c)+path('M12 30Q50 52 88 30M11 68Q50 48 89 68M50 6V94','none','#fff4d6',5)
 elif kind=='chest':a=rect(9,37,82,51,'#b88452',7)+path('M9 40Q10 5 50 8Q90 5 91 40Z',c)+rect(42,32,16,38,'#f5cd64',4)+circle(50,50,4,'#365568')
 elif kind=='house':a=rect(15,38,70,55,c,3)+path('M5 42L50 5L95 42','#b87863')+rect(28,50,17,21,'#fff2bb',2)+rect(58,55,16,38,'#6e8e91',2)
 elif kind=='pod':a=circle(50,43,35,c)+circle(50,40,20,'#d6edef')+path('M25 68L50 99L75 68','#6d8396')+rect(3,29,16,44,'#365568',6)+rect(81,29,16,44,'#365568',6)
 elif kind=='star':a=star(50,50,46,c)
 elif kind=='apple':a=circle(37,56,29,c)+circle(63,56,29,c)+path('M50 28Q42 4 67 4','none','#628e58',7)+path('M55 20Q85 0 88 28Q65 35 55 20','#86b574')
 elif kind=='person':a=circle(50,22,17,'#e9b593')+rect(29,42,42,38,c,12)+line(30,51,13,70,c,13)+line(70,51,87,70,c,13)+line(38,75,33,98,'#637f9e',13)+line(62,75,67,98,'#637f9e',13)
 else:raise ValueError(kind)
 return f'<g transform="translate({x} {y}) scale({s})">{a}</g>'
def tiles(vals,cols=4,colors=None,x=120,y=100,w=86):
 a=''
 for i,v in enumerate(vals):
  X=x+i%cols*(w+10);Y=y+i//cols*(w+10);c=(colors or COL)[i%len(colors or COL)]
  a+=rect(X,Y,w,w,c,12)
  if v:a+=text(X+w/2,Y+w*.66,v,int(w*.45),'#fff8e5')
 return a

def board(kind):
 a=rect(120,50,400,320,'#406d76',22)
 if kind in ['tic-tac-toe','ultimate-tic-tac-toe']:
  for n in [1,2]:a+=line(170+n*100,70,170+n*100,350,'#e4e8cc',6)+line(170,70+n*93,470,70+n*93,'#e4e8cc',6)
  for x,y,t in [(220,135,'X'),(320,230,'O'),(420,325,'X'),(420,135,'O')]:a+=text(x,y,t,66,'#f2cd76' if t=='X' else '#e8a38a')
  if kind.startswith('ultimate'):a+=rect(450,275,100,100,'#83a5a8',8)+text(500,343,'X',55)
 elif kind in ['connect-four','hex','mastermind','minesweeper','whack-a-mole']:
  cols=7 if kind=='connect-four' else 5;rows=5 if kind in ['connect-four','hex'] else 4
  for row in range(rows):
   for col in range(cols):
    x=160+col*(320/(cols-1));y=90+row*62;c='#b7d2ca'
    if kind=='connect-four' and row>1:c=['#ecb85d','#d88168'][(col+row)%2]
    if kind=='mastermind':c=COL[(col+row*2)%6]
    if kind=='minesweeper':a+=rect(x-23,y-23,46,46,'#a9cbc2',5);a+=text(x,y+11,(col+row)%3+1,26) if row>1 else '';continue
    if kind=='hex':
     X=155+col*65+(row%2)*20;Y=90+row*55;pts=' '.join(f'{X+26*math.cos(n*math.pi/3):.1f},{Y+26*math.sin(n*math.pi/3):.1f}' for n in range(6));a+='<polygon points="'+pts+'" fill="'+('#e1a17e' if col==row else '#b7d2ca')+'"/>'
    else:a+=circle(x,y,22,c)
  if kind=='whack-a-mole':a+=token('bear',270,155,.8,'#b28a69')
 elif kind in ['chess','chess-puzzles','checkers','reversi']:
  for row in range(6):
   for col in range(6):a+=rect(145+col*57,65+row*48,57,48,['#a4c0b4','#f2dfb0'][(row+col)%2],0)
  if kind in ['chess','chess-puzzles']:
   a+=token('crown',240,145,1,'#f8ecce')+token('crown',365,230,.7,'#497486')
   if kind=='chess-puzzles':a+=path('M180 290L180 180L250 180','none','#d68266',9)
  else:
   for i in range(8 if kind=='checkers' else 4):a+=circle(174+(i%5)*57 if kind=='checkers' else 290+(i%2)*57,90+(i//5)*145 if kind=='checkers' else 185+(i//2)*48,20,['#37606a','#fff4d2'][i%2])
 else:raise ValueError(kind)
 return a

def make(k):
 # These scenes deliberately depict the game's toys/board, not an instruction
 # page or a live game. No answers, hitboxes, timers, or baked-in UI controls.
 a='';night=k in ['space-survival','night-sky','fireworks-touch','lights-on-off'];bg='#213c61' if night else '#e3eee2';ground='#345876' if night else '#c6ddbd'
 a+=rect(0,0,640,420,bg,0)+path('M0 310Q180 260 340 315T640 285V420H0Z',ground)
 if k=='simon-says':
  for i,c in enumerate(['#86b18a','#df9581','#e6c474','#8aacca']):
   q=i*math.pi/2;Q=(i+1)*math.pi/2;a+=path(f'M320 210L{320+145*math.cos(q)} {210+145*math.sin(q)}A145 145 0 0 1 {320+145*math.cos(Q)} {210+145*math.sin(Q)}Z',c,'#e2eee0',8)
  a+=circle(320,210,35,'#e5dec5')
 elif k=='battleships':
  a+=rect(90,55,460,310,'#9ec8cf',14)
  for x in range(130,540,55):a+=line(x,65,x,355,'#c9e2db',2)
  for y in range(95,355,55):a+=line(100,y,540,y,'#c9e2db',2)
  a+=path('M150 230H410L370 280H190Z','#7899a6')+rect(220,180,100,50,'#7899a6',5)+line(270,180,270,105,'#7899a6',7)+path('M277 105L345 155H277Z','#f0d69e')
 elif k in ['tic-tac-toe','ultimate-tic-tac-toe','connect-four','hex','mastermind','minesweeper','whack-a-mole','chess','chess-puzzles','checkers','reversi']:a+=board(k)
 elif k=='memory-match':a+=tiles(['?','?','?','?','?','?'],3,x=170,y=90,w=90)+token('cat',280,188,.85,'#f2ca76')+token('cat',380,88,.85,'#f2ca76')
 elif k in ['sudoku','nonogram','puzzle-2048','threes-puzzle','copy-the-pattern','jigsaw-puzzle','sliding-puzzle','dots-and-boxes','logic-grid-puzzle']:
  vals={'sudoku':['1','','3','','','4','','2','3','','2','','','2','','4'],'nonogram':['','','','','','■','■','','','■','■','','','','',''],'puzzle-2048':['2','4','','','8','16','','','2','4','32','','','','',''],'threes-puzzle':['1','2','3','6','3','6','12','24','1','2','3','6'],'copy-the-pattern':['','●','','●','','●','●','','●'],'jigsaw-puzzle':['◒','◓','◒','◓','◒','◓','◒','◓','◒'],'sliding-puzzle':['1','2','3','4','5','6','7','8',''],'dots-and-boxes':['•','•','•','•','•','•','•','•','•'],'logic-grid-puzzle':['✓','','×','','✓','','×','','✓']}[k]
  a+=tiles(vals,4 if len(vals)>9 else 3,x=145 if len(vals)>9 else 180,y=45,w=75 if len(vals)>9 else 94)
  if k=='jigsaw-puzzle':a+=token('tree',260,92,1.4,'#6da47c')
 elif k in ['word-scramble','word-search','guess-the-word','cryptogram','morse-code-challenge','word-ladder','scrabble','scrabble-defense','word-family-workshop']:
  words={'word-scramble':'TAC','word-search':'CATBRAINSETOP','guess-the-word':'C_T','cryptogram':'ABC?','morse-code-challenge':'·−−·','word-ladder':'CATCOT','scrabble':'PLAY','scrabble-defense':'TOWER','word-family-workshop':'CATMAT'}[k]
  a+=tiles(list(words),4 if len(words)>8 else 3 if len(words)%3==0 else len(words),x=140 if len(words)>8 else 160,y=60 if len(words)>8 else 115,w=70)
  if k=='scrabble-defense':a+=token('tree',40,190,1.3,'#6b9d70')+token('tree',475,150,1.3,'#76ae7b')
  elif k=='word-family-workshop':a+=rect(125,50,380,300,'#9ccac2',28)+token('cat',265,62,1.35,'#e19b60')+tiles(list('C AT'.replace(' ','')),3,x=180,y=245,w=85)
  else:a+=token('star',430,265,.75,'#dfb45c')
 elif k in ['odd-one-out','pattern-complete','number-sequence','quick-math','math-target','color-match','shape-sorter','shadow-match','sequence-puzzle','code-breaker']:
  vals={'odd-one-out':['●','●','▲','●'],'pattern-complete':['●','▲','●','?'],'number-sequence':['2','4','6','?'],'quick-math':['2','+','3'],'math-target':['4','+','2','=','6'],'color-match':['●','●','●','●'],'shape-sorter':['●','▲','■'],'shadow-match':['▲','●','■'],'sequence-puzzle':['1','2','3','4'],'code-breaker':['3','1','7','?']}[k]
  a+=tiles(vals,len(vals),x=70 if len(vals)>3 else 165,y=160,w=80)
  if k in ['shape-sorter','shadow-match']:a+=tiles(['▲','●','■'],3,colors=['#809a9c'],x=165,y=270,w=80)
 elif k in ['uno','higher-or-lower','rock-paper-scissors','dominoes','solitaire','card-battle-game','auto-battler','slot-machine']:
  a+=f'<ellipse cx="320" cy="230" rx="260" ry="155" fill="#57958a"/>'
  vals={'uno':['2','↶','4'],'higher-or-lower':['3','↑','8'],'rock-paper-scissors':['●','■','✂'],'dominoes':['••','•••','••••'],'solitaire':['A','2','3'],'card-battle-game':['♜','★','♞'],'auto-battler':['♞','♜','♟'],'slot-machine':['★','●','♦']}[k]
  for i,v in enumerate(vals):a+=rect(140+i*128,110+i%2*20,105,165,'#fff4d2',14)+text(193+i*128,205+i%2*20,v,48,COL[i])
 elif k in ['fishing-catch','gentle-creatures','duck-shoot','feed-the-animal']:
  a+=path('M0 170Q80 150 160 170T320 170T480 170T640 170V420H0Z','#85c9cf')
  if k=='fishing-catch':a+=path('M125 40Q420 10 410 245','none','#9d7952',8)+line(410,245,410,280,'#eef5e0',3)+token('fish',310,260,1.25,'#e9b15c')
  elif k=='duck-shoot':a+=token('duck',100,130,1.2,'#e0ae59')+token('duck',350,220,1.3,'#c6ab70')
  elif k=='feed-the-animal':a+=token('monkey',245,115,1.7,'#b58c68')+path('M150 245Q175 330 255 290Q170 290 150 245','#eac35d')
  else:a+=token('fish',90,210,1.25,'#e6b656')+token('fish',350,145,1.7,'#7c9cce')
 elif k in ['catch-the-falling-objects','fruit-slice','bubble-pop','pop-and-sparkle','color-splash','finger-trails','fireworks-touch','snow-day','make-it-rain','night-sky']:
  if k in ['catch-the-falling-objects','fruit-slice']:
   for x,y,s,c in [(110,85,1.2,'#e28e72'),(310,185,1.5,'#e7b856'),(470,55,.9,'#9dbb78')]:a+=token('apple',x,y,s,c)
   if k=='catch-the-falling-objects':a+=path('M210 320H430L402 400H238Z','#b78c5e')+path('M235 323Q320 220 405 323','none','#b78c5e',9)
   else:a+=path('M100 330Q330 140 535 245','none','#fff6d3',12)
  elif k in ['bubble-pop','pop-and-sparkle']:
   for i,(x,y,r) in enumerate([(140,140,55),(325,255,65),(490,135,75),(190,340,32)]):a+=circle(x,y,r,COL[i])+circle(x-r*.3,y-r*.4,r*.15,'#fff6db')
   if k=='pop-and-sparkle':a+=star(320,90,42,'#e8bd5c')
  elif k=='color-splash':
   for i in range(6):a+=circle(140+i%3*170,120+i//3*170,60,COL[i])+circle(185+i%3*170,90+i//3*170,22,COL[i])
  elif k=='finger-trails':
   a+=path('M80 320C140 40 360 350 540 100','none','#a48bc0',20)
   for x,y in [(110,230),(230,165),(370,215),(520,130)]:a+=star(x,y,32,'#efc16d')
  elif k=='fireworks-touch':
   for x,y,c in [(170,160,'#eebf61'),(445,185,'#d88aaa')]:
    for n in range(12):
     q=n*math.pi/6;a+=line(x+math.cos(q)*30,y+math.sin(q)*30,x+math.cos(q)*95,y+math.sin(q)*95,c,7)
   a+=star(320,315,30,'#91c5c4')
  elif k=='night-sky':
   a+=circle(485,95,53,'#f2d785')+circle(505,78,48,bg)
   for x,y in [(110,80),(230,160),(170,280),(350,300),(430,210)]:a+=star(x,y,14,'#f4df9c')
   a+=path('M110 80L230 160L170 280L350 300L430 210','none','#9fb9c9',3)
  else:
   a+=circle(230,95,50,'#fff5dc')+circle(300,70,65,'#fff5dc')+circle(370,95,50,'#fff5dc')
   if k=='make-it-rain':
    for x in range(180,470,55):a+=line(x,190,x-20,260,'#72a9c3',10)
   else:a+=circle(320,310,65,'#fff5dc')+circle(320,220,45,'#fff5dc')+circle(306,213,4,'#365568')+circle(334,213,4,'#365568')+path('M320 225L358 234L320 239','#dc9469')
 elif k in ['top-down-racing','time-trial-racer','highway-hauler','truck-repair-bay']:
  if k=='truck-repair-bay':
   a+=rect(65,85,510,260,'#b9cbd0',16)
   for x in [95,280,465]:a+=rect(x,120,120 if x<460 else 80,190,'#6f939e',7)
   a+=token('truck',100,190,1.8,'#dd9073')+token('truck',340,225,1.3,'#87afc1')
  else:
   a+=path('M-40 340Q230 250 330 190T680 30','none','#758c99',120)+path('M-40 340Q230 250 330 190T680 30','none','#eee7c5',5)
   a+=token('truck' if k=='highway-hauler' else 'car',235,150,1.9,'#e18d70' if k!='time-trial-racer' else '#e4bb5e')
   if k=='time-trial-racer':a+=circle(110,90,50,'#fff4d5')+line(110,90,110,60)+line(110,90,139,102)
 elif k in ['archery-challenge','basketball-shot','penalty-shootout','air-hockey','pool-billiards','mini-golf','roll-the-ball']:
  if k=='archery-challenge':
   for r,c in [(125,'#f5e5bd'),(95,'#df9a7b'),(65,'#94bfca'),(30,'#e7c16e')]:a+=circle(350,205,r,c)
   a+=line(85,330,347,205,'#7b705a',8)+path('M330 199L354 202L342 223','#657989')
  elif k=='basketball-shot':a+=rect(310,60,190,130,'#e8ddbb',10)+line(405,190,405,365,'#718a94',14)+f'<ellipse cx="350" cy="190" rx="65" ry="15" fill="none" stroke="#d88566" stroke-width="10"/>'+path('M290 198L310 275H390L410 198','none','#fff6db',4)+token('ball',135,210,1.2,'#de9560')
  elif k=='penalty-shootout':a+=path('M175 295V110H525V295','none','#fff4d5',13)+path('M175 295L240 70H585L525 295M175 110L240 70','none','#9bb5aa',5)+token('ball',120,285,.8,'#f3e2b1')
  elif k=='air-hockey':a+=rect(75,75,490,270,'#9ac9ce',28)+line(320,80,320,340,'#fff2d2',6)+circle(320,210,65,'#b6dcdb')+circle(200,235,36,'#d7866a')+circle(435,150,36,'#deb760')+circle(355,270,20,'#446c7d')
  elif k=='pool-billiards':
   a+=rect(70,65,500,300,'#a78361',26)+rect(90,85,460,260,'#76a48b',20)
   for i,(x,y) in enumerate([(350,180),(385,200),(420,220),(385,240),(350,260)]):a+=circle(x,y,18,COL[i])
   a+=circle(210,230,19,'#fff0d0')+line(110,315,190,245,'#e2c59b',8)
  elif k=='mini-golf':a+=path('M110 350Q170 110 490 110','none','#a3c27b',130)+circle(480,110,18,'#486c64')+line(485,110,485,25,'#486c64',5)+path('M485 25L550 45L485 60','#d78a69')+circle(160,320,18,'#fff5de')
  else:a+=path('M90 150L450 325H570','none','#a98d6b',20)+token('ball',120,90,1.2,'#e8be66')
 elif k in ['tower-defense','cat-defense','scrabble-defense','dungeon-crawler','rpg-battle','roguelike-arena','crown-and-banner','knights-march','mine-for-the-one-piece','math-workshop','treasure-hunt','hot-and-cold','robot-commands','laser-maze','space-survival','snake']:
  if k=='space-survival':
   a+=token('rocket',245,125,1.8,'#dca07c')
   for x,y,r in [(100,100,30),(490,270,45),(485,75,20),(150,340,20)]:a+=circle(x,y,r,'#8aa4b4')
  elif k=='mine-for-the-one-piece':
   a+=rect(0,130,640,100,'#c3a477',0)+rect(0,230,640,100,'#a48c72',0)+rect(0,330,640,90,'#7d7980',0)+path('M320 130V305','none','#58646b',100)+token('pod',260,145,1.2,'#e2b663')+token('chest',470,300,.8,'#e5bb60')
   for x,y in [(120,190),(480,250),(180,340)]:a+=star(x,y,23,'#d78d67')
  elif k=='math-workshop':a+=path('M200 420Q190 250 320 120T390 0','none','#8ac6cf',110)+path('M120 220Q310 130 500 220','none','#bb9466',35)+token('tree',40,90,1.3,'#8ab27a')+token('flower',490,240,1.1,'#e8aa7d')
  elif k=='snake':a+=path('M150 110H440V230H220V325H470','none','#8eae74',45)+circle(470,325,28,'#8eae74')+circle(480,315,4,'#355b5c')+token('apple',450,50,.7,'#db8b6b')
  elif k in ['robot-commands','laser-maze']:
   a+=rect(110,65,420,300,'#b8cec6',15)+path('M170 300V230H300V140H450','none','#ebc36d',12)
   a+=token('robot',130,250,.75,'#739fae') if k=='robot-commands' else path('M150 310L280 230L230 120L480 100','none','#d58174',10)
   a+=star(470,105,25,'#e8bc5e')
  elif k in ['treasure-hunt','hot-and-cold']:a+=rect(105,70,430,285,'#e7dab2',12)+path('M160 300Q240 80 315 245T475 120','none','#b39c7a',8)+token('chest',400,85,.9,'#deb462')+token('tree',100,75,.9,'#90ad7b')
  else:
   a+=path('M-20 335Q180 320 280 180T660 170','none','#d5bd8a',65)
   if k in ['tower-defense','cat-defense']:
    for x,y in [(120,165),(365,240),(460,70)]:a+=rect(x,y+45,60,75,'#88a7a5',6)+token('cat' if k=='cat-defense' else 'robot',x-10,y,.8,'#e2b66c')
   elif k in ['crown-and-banner','knights-march']:a+=rect(370,100,145,175,'#91abb0',8)+token('crown',390,30,1,'#e6bd69')+token('person',125,220,1.4,'#7c9caf')
   elif k=='dungeon-crawler':a+=rect(350,75,170,255,'#89a4a4',12)+rect(385,120,100,210,'#496b77',40)+token('person',130,180,1.5,'#83a6b2')+token('chest',405,230,.65,'#e5bc69')
   elif k=='roguelike-arena':a+=f'<ellipse cx="320" cy="250" rx="210" ry="120" fill="#a2be9a"/>'+token('person',255,180,1.3,'#83a6b2')+token('monster',105,155,.95,'#a697ba')+token('monster',430,245,.8,'#d49a83')
   else:a+=token('person',140,180,1.5,'#83a6b2')+token('monster',390,160,1.7,'#a697ba')+text(315,225,'VS',38)
 elif k in ['dress-up','manners-garden','peek-reveal','sound-buttons','baby-piano','magic-garden','big-small','sleepy-animals','lights-on-off','spin-the-wheel','puddle-splash','bath-time','funny-faces','touch-the-body-part','stack-the-blocks','knock-it-down','build-a-monster','letter-sound-hunt','animal-sound-guessing-game','flag-guessing-game','trivia-battle','spot-the-difference','follow-the-cups','rhythm-game','memory-sequence-adventure','reaction-timer','red-light-green-light','tank-duel']:
  if k=='dress-up':a+=token('person',240,45,2.4,'#9b91be')+path('M293 190L230 350H410L347 190','#b69dca')+token('star',110,120,.7,'#e4bf6b')
  elif k=='baby-piano':
   a+=rect(65,130,510,190,'#719fa4',18)
   for i in range(8):a+=rect(80+i*61,145,54,155,'#fff2d1',7)
   for i in [0,1,3,4,5]:a+=rect(121+i*61,145,31,92,'#3e6273',5)
  elif k in ['stack-the-blocks','knock-it-down']:
   for i in range(6):a+=rect(170+i%3*100,290-i//3*100,90,90,COL[i],8)
   if k=='knock-it-down':a+=token('ball',420,250,1,'#e3bb64')+path('M420 275L370 260','none','#6c929b',7)
   else:a+=rect(270,90,90,90,'#a795c0',8)
  elif k=='spin-the-wheel':
   for i in range(8):
    q=i*math.pi/4;Q=(i+1)*math.pi/4;a+=path(f'M320 210L{320+140*math.cos(q)} {210+140*math.sin(q)}A140 140 0 0 1 {320+140*math.cos(Q)} {210+140*math.sin(Q)}Z',COL[i%6])
   a+=circle(320,210,28,'#fff2d5')+path('M300 45H340L320 88','#486978')
  elif k=='lights-on-off':a+=token('house',175,80,2.7,'#849fac')
  elif k=='bath-time':a+=path('M100 220H540L500 345H140Z','#9ac9ce')+token('duck',260,135,1.3,'#e3bc66')+circle(150,180,26,'#edf3dc')+circle(470,130,37,'#edf3dc')
  elif k=='puddle-splash':a+=f'<ellipse cx="320" cy="285" rx="220" ry="65" fill="#8fbecb"/>'+token('monster',255,145,1.3,'#9dbb79')+path('M180 270L150 230M460 260L490 220','none','#8fbecb',10)
  elif k=='big-small':a+=token('star',110,220,.8,'#e4bd65')+token('star',320,80,2.2,'#e4bd65')
  elif k in ['funny-faces','build-a-monster']:a+=token('monster' if k=='build-a-monster' else 'bear',210,85,2.2,'#9c99c5')+star(490,110,30,'#e5bd69')
  elif k=='touch-the-body-part':a+=token('person',220,45,2.5,'#7fa8ac')+circle(180,165,28,'#e4bb69')+line(200,165,300,115,'#e4bb69',6)
  elif k in ['magic-garden','manners-garden','sleepy-animals','peek-reveal','sound-buttons','animal-sound-guessing-game','spot-the-difference']:
   a+=token('bear' if k=='manners-garden' else 'dog',110,160,1.6,'#d8ad7a')+token('cat',360,175,1.5,'#d79776')
   if k in ['magic-garden','manners-garden']:a+=token('flower',270,140,1.2,'#e3a17e')+token('flower',490,90,.8,'#b19cc2')
   elif k=='sleepy-animals':a+=circle(320,90,40,'#e5c26d')+circle(338,78,35,bg)
   elif k=='peek-reveal':a+=rect(90,250,160,120,'#a7b87d',8)+rect(350,250,160,120,'#d8a27d',8)
   elif k in ['sound-buttons','animal-sound-guessing-game']:a+=path('M290 130L320 100V180L290 150H275V130Z','#739ca7')+path('M338 110Q375 140 338 170','none','#739ca7',6)
   else:a+=line(320,65,320,355,'#fff3cf',6)+star(490,135,25,'#e4bd6a')
  elif k=='letter-sound-hunt':a+=token('ball',100,200,1.2,'#db9879')+token('bear',395,160,1.4,'#c09a75')+circle(290,100,45,'#a5bd84')+line(290,145,270,235,'#6f8c8a',3)
  elif k=='flag-guessing-game':
   for i in range(3):a+=line(140+i*170,95,140+i*170,330,'#7f959b',6)+rect(145+i*170,100,125,85,COL[i],0)+rect(145+i*170,128,125,28,'#f5e6ba',0)
  elif k=='trivia-battle':a+=circle(220,215,105,'#87b4bd')+path('M180 125Q260 150 230 220L170 250L160 300M290 195L240 240L275 280','none','#b3ca8d',35)+text(430,245,'?',140,'#d6ab66')
  elif k=='follow-the-cups':
   for i in range(3):a+=path(f'M{120+i*155} 130L{105+i*155} 300H{230+i*155}L{215+i*155} 130Z',COL[i])
   a+=circle(322,330,22,'#e4be67')
  elif k in ['rhythm-game','memory-sequence-adventure']:
   a+=tiles(['●','●','●','●'],4,x=115,y=200,w=90)+path('M160 90V165Q125 180 125 157Q125 140 160 145M160 90L205 80V155Q170 170 170 147Q170 130 205 135','#7a9bac')
  elif k=='reaction-timer':a+=circle(320,210,140,'#fff0ce')+circle(320,210,110,'#93bfad')+line(320,210,320,120,'#486978',12)+line(320,210,390,255,'#486978',12)+rect(290,35,60,35,'#759aa3',7)
  elif k=='red-light-green-light':a+=rect(240,40,160,330,'#587780',25)+circle(320,130,55,'#d99076')+circle(320,280,55,'#a8c88c')
  elif k=='tank-duel':a+=token('car',90,215,1.6,'#86a481')+line(175,255,280,200,'#86a481',15)+token('car',410,160,1.4,'#c1aa7a')+line(465,200,350,145,'#c1aa7a',15)
  else:raise ValueError(k)
 else:raise ValueError('No scene for '+k)
 if k=='hot-and-cold':a+=rect(50,95,32,190,'#fff2d6',16)+rect(60,145,12,125,'#d98f78',6)+circle(66,280,25,'#d98f78')
 if k=='memory-sequence-adventure':a+=circle(510,105,50,'#fff2d3')+path('M510 65L530 120L510 107L490 120Z','#7e9eac')+path('M100 340Q220 280 380 340','none','#c6ad79',8)
 if k=='crown-and-banner':
  for x,c in [(90,'#e0a079'),(220,'#9b9ec4'),(540,'#88b39c')]:a+=line(x,80,x,185,'#7c9397',5)+path(f'M{x} 80H{x+60}L{x+45} 105L{x+60} 130H{x}Z',c)
 if k=='knights-march':a+=token('person',40,255,.85,'#ceb16e')+token('person',220,265,.8,'#86ad8a')
 if k=='animal-sound-guessing-game':a+=circle(510,80,43,'#fff1d0')+text(510,97,'?',50,'#7898a8')
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">'+a+'</svg>\n'
source=Path('Services/BuiltInGames.cs').read_text();keys=dict(re.findall(r'public const string (\w+) = "([^"]+)"',source));entries=[(title,keys[key])for title,key in re.findall(r'new BuiltInGame\("([^"]+)", "[^"]+", (\w+)',source)]
entries += [('Crown & Banner','crown-and-banner'),('Highway Hauler','highway-hauler'),('Word Machine','word-family-workshop'),('Letter Sound Hunt','letter-sound-hunt'),('Truck Repair Bay','truck-repair-bay')]
for title,key in entries:(OUT/(key+'.svg')).write_text(make(key))
assert len(entries)==118
assert len({(OUT/(key+'.svg')).read_text() for _,key in entries})==118, 'Each game must have its own composition'
print('Wrote',len(entries),'individual vector compositions,',sum(f.stat().st_size for f in OUT.glob('*.svg')),'bytes')
