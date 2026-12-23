from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.worksheet.table import Table
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
B=[l.split('|') for l in '''Power Surge|Energy guns do 40% more damage|2|Damage type|Weak Energy
Inferno|Heat guns do 40% more damage|2|Damage type|Weak Heat
Iron Fist|Physical guns do 40% more damage|2|Damage type|Weak Physical
Mixed Fire|+35% damage if your last hit was a different type|2|Damage type|Solo Type
Laser Show|Lasers and beams do 100% more damage|2|Weapon kind|
Missile Rain|Missiles and rockets do 70% more damage|2|Weapon kind|Weak Heat
Flame On|Flamethrowers do 80% more damage|2|Weapon kind|Weak Heat
Buckshot|Shotguns do 25% more damage|2|Weapon kind|
Blade Master|Swords, saws and scythes do 50% more damage|2|Weapon kind|Close Guard
Old School|Cannons and plasma guns do 100% more damage|1|Weapon kind|
Bullet Hose|Machine guns do 100% more damage|2|Weapon kind|Weak Physical, Thick Skin
Boom|Launchers do 65% more damage|2|Weapon kind|
Hooked|Harpoons do 100% more damage and get 1 extra use|2|Weapon kind|Anchored
Ram Raid|Charges do 100% more damage and get 1 extra use|1|Weapon kind|Weak Physical
Drone Swarm|Drones do 75% more damage|3|Weapon kind|Drone Jammer, Thick Skin
Big Boots|Stomps do 75% more damage|2|Weapon kind|Close Guard, Weak Physical
Magnet Storm|Guns that pull do 60% more damage|1|Weapon kind|Anchored
Heavy Hitters|Guns with 1 shot do 50% more damage|2|How you shoot|Bullet Shield, Damage Cap
Burst Fire|Guns with 2 to 4 shots do 60% more damage|2|How you shoot|
Bullet Storm|Guns with 5 or more shots do 30% more damage|2|How you shoot|
Close Combat|+30% damage from 1 or 2 tiles away|2|How you shoot|Close Guard
Sniper|+40% damage from 5 or more tiles away|2|How you shoot|Long Guard
Item of the Week|3 chosen guns that few people use do 60% more damage|1|How you shoot|
Underdogs|Guns that are not Mythic do 40% more damage|2|How you shoot|
Fever|Heat guns heat enemies up 40% more|2|Heat and energy|Cold Blooded
Boiling Point|+40% damage to enemies above 75% heat|2|Heat and energy|Cold Blooded
Meltdown|An overheated enemy always loses its whole turn|2|Heat and energy|Cold Blooded
Heat Wave|Enemies gain 25 heat every turn|2|Heat and energy|Cold Blooded
Burn|Heat hits burn for 15 damage, 2 turns long|2|Heat and energy|Weak Heat
Short Circuit|You drain 40% more energy|2|Heat and energy|Big Batteries
Blackout|+40% damage to enemies below 25% energy|2|Heat and energy|Big Batteries
Leech|You get half of the energy you drain|1|Heat and energy|Weak Batteries
Weak Cells|Enemies get back 50% less energy|2|Heat and energy|Big Batteries
Crusher|Physical hits break 3 extra armor|2|Heat and energy|Weak Physical
Wall Slam|25 extra damage when you push an enemy into the wall|1|Heat and energy|Anchored
Combo|Your second hit in the same turn does 40% more damage|2|Smart play|Cold Start
Finisher|+50% damage to enemies under 30% health|2|Smart play|Damage Cap
Opener|Your first hit on each enemy does double damage|2|Smart play|Glass Dome, Bullet Shield, Damage Cap
Drumbeat|Every 4th hit does double damage|2|Smart play|Damage Cap, Slippery
Comeback|+40% damage while you are under 35% health|2|Smart play|
Snowball|+4% damage for every kill, up to +40%|2|Smart play|
Full Throttle|+30% damage while your heat is above 60%|2|Smart play|Hot Zone
Thick Plates|You have 30% more health|2|Stay alive|Worn Out
Guardian|+12 to all your resistances|2|Stay alive|Thin Armor, Piercing
Shield Up|The first hit of every enemy does nothing to you|3|Stay alive|Opening Strike
Thorns|25% of the damage you take goes back to the enemy|1|Stay alive|
Repair Bot|Every kill heals 8% of your health|3|Stay alive|Last Word
Second Wind|The first time you would die, you keep 25% health|2|Stay alive|
Vampire Guns|You heal 8% of the damage you do|2|Stay alive|Acid Rain
Care Package|You get a repair kit (25% health) after every boss|2|Stay alive|Small Repairs
Ice Cold|You cool 40% more|2|Fuel|Rusty Coolers
Cool Guns|Your guns make 40% less heat|2|Fuel|Hot Zone
Full Tank|40% more energy, and you get it back 40% faster|2|Fuel|Weak Batteries, Small Tank
Recharge|Every kill fills your energy and ammo|2|Fuel|Weak Batteries
Deep Pockets|Guns with limited uses get 1 extra use|2|Fuel|
Reload|All used-up guns come back after every boss|2|Fuel|
Bonus Turn|You get 1 extra action every 3rd turn|3|Fuel|Extra Turn, Double Time
Light Feet|You can move 1 tile further|1|Fuel|'''.split('\n')]
D=[l.split('|') for l in '''Big Mechs|Enemies have 25% more health|1|Size|Heavy Mechs, Colossal Mechs
Heavy Mechs|Enemies have 50% more health|2|Size|Big Mechs, Colossal Mechs
Colossal Mechs|Enemies have double health|3|Size|Big Mechs, Heavy Mechs
Royal Bosses|Bosses have 75% more health|2|Size|Colossal Mechs
Fast Growth|Enemies get stronger 50% faster with every kill|3|Size|
Boss Rush|A boss comes every 4 enemies instead of every 5|2|Size|
Extra Turn|Enemies get 1 more action every turn|3|Turns|Double Time, Bonus Turn
Double Time|Enemies get 1 more action every 2nd turn|2|Turns|Extra Turn, Bonus Turn
Ambush|Every new enemy goes first|1|Turns|Cold Start
Cold Start|You only have 1 action in the first turn of each fight|2|Turns|Ambush, Combo
Short Temper|Enemies get angry after 6 turns instead of 10|2|Turns|
Bullet Shield|Enemies start with a shield that eats your first 5 bullets|2|Defence|Glass Dome, Heavy Hitters, Opener
Glass Dome|The first hit of every turn does half damage|3|Defence|Bullet Shield, Opener
Hardened|Enemies get +15 to all resistances|2|Defence|Reactive Armor
Reactive Armor|Enemies get +5 resistance to the type that hit them, up to +25|2|Defence|Hardened
Thick Skin|Hits under 30 damage do half|2|Defence|Drone Swarm, Bullet Hose
Damage Cap|One hit can take at most 20% of an enemy's health|2|Defence|Heavy Hitters, Finisher, Opener, Drumbeat
Slippery|Every 4th hit on an enemy misses|2|Defence|Drumbeat
Regrowth|Enemies heal 5% every turn|2|Defence|Second Life
Last Stand|Every enemy survives once with 1 health|1|Defence|Second Life
Second Life|Every enemy comes back once with 25% health|2|Defence|Last Stand, Regrowth
Close Guard|Enemies take 30% less damage from 1 or 2 tiles away|2|Defence|Long Guard, Close Combat, Blade Master, Big Boots
Long Guard|Enemies take 30% less damage from 5 or more tiles away|2|Defence|Close Guard, Sniper
Anchored|Enemies can't be pushed or pulled|1|Defence|Hooked, Magnet Storm, Wall Slam
Shifters|Every enemy changes its immunity every 3 turns|2|Defence|All Elite
All Elite|No normal enemies: every enemy is immune to something|2|Defence|Shifters
Cold Blooded|Enemies cool twice as much|2|Defence|Fever, Boiling Point, Meltdown, Heat Wave
Big Batteries|Enemies have 75% more energy|1|Defence|Short Circuit, Blackout, Weak Cells
Sharp Guns|Enemies do 25% more damage|2|Attack|Glass Cannons
Glass Cannons|Enemies do 60% more damage but have 25% less health|2|Attack|Sharp Guns
Rage|Enemies do 10% more damage every turn they live, up to +60%|2|Attack|
Revenge|Enemies do 40% more damage under 30% health|1|Attack|
Opening Strike|Every enemy's first hit does double damage|2|Attack|Shield Up
Armor Eater|Every hit takes 2 of your resistance until that enemy dies|2|Attack|Piercing
Piercing|Enemies ignore half of your resistance|2|Attack|Armor Eater, Thin Armor, Guardian
Vampires|Enemies heal 30% of the damage they do|2|Attack|
Extra Drone|Every enemy brings a drone|2|Attack|
Hot Shots|Enemy hits give you 12 heat|2|Attack|Heat Leak, Hot Zone
Static|Enemy hits drain 10 of your energy|2|Attack|Weak Batteries
Slow Burn|Enemy hits burn you for 10 damage, 2 turns long|2|Attack|
Long Arms|Enemy guns reach 1 tile further|1|Attack|
Kickback|Enemy hits push you back 1 tile|1|Attack|
Last Word|A dying enemy hits you for 40 damage|2|Attack|Repair Bot
Hot Zone|Your guns make 40% more heat|2|On you|Cool Guns, Heat Leak, Hot Shots
Heat Leak|You gain 12 heat every turn|2|On you|Hot Zone, Hot Shots
Rusty Coolers|You cool 35% less|2|On you|Ice Cold
Hot Seat|Overheating also costs 8% of your health|1|On you|
Weak Batteries|You get back 30% less energy|2|On you|Full Tank, Recharge, Leech, Static
Small Tank|You can hold 35% less energy|1|On you|Full Tank
Weapon Tax|Every shot costs 5 more energy|1|On you|
Thin Armor|Your resistances are halved|2|On you|Guardian, Piercing
Worn Out|You have 20% less health|2|On you|Thick Plates
Acid Rain|You lose 2% health every turn|2|On you|Vampire Guns
Small Repairs|You are repaired half as much after a boss|1|On you|Care Package
Jammed|You can't fire the same gun two turns in a row|3|On you|Solo Type
Solo Type|Using the same damage type twice in a row does 30% less|2|On you|Jammed, Mixed Fire
Drone Jammer|Your drones don't work|2|On you|Drone Swarm
Weak Physical|Your physical guns do 40% less damage|2|On you|Iron Fist, Ram Raid, Bullet Hose, Big Boots, Crusher
Weak Heat|Your heat guns do 40% less damage|2|On you|Inferno, Missile Rain, Flame On, Burn
Weak Energy|Your energy guns do 40% less damage|2|On you|Power Surge'''.split('\n')]
C=[l.split('|') for l in '''Lucky Shot|Buff|Pointless or unfair|15% chance of double damage lets luck decide who wins. Drumbeat does the same without luck.
Head Start|Buff|Pointless|Only helps against the very first enemy.
Double Ability|Buff|Pointless for now|Only 2 torsos have an ability so far. Good to bring back once every mythic torso has one.
Magnet and Shove|Buff|Pointless|Pulling or pushing 1 tile more changes almost nothing. Magnet Storm and Wall Slam replace them.
Overload|Buff|Too weak|10 energy drain is tiny next to about 190 energy. Short Circuit replaces it.
Top Heavy and Side Arms|Buff|Too broad|Everybody uses top and side guns, so it is just more damage for all.
Railroad|Buff|Too small|Only 3 snipers and railguns exist. Sniper covers it.
Plasma Party|Buff|Too weak|Plasma guns do about 20 damage. Even doubled, a normal good gun does more. Now part of Old School.
Heat +100% or Energy +100%|Buff|Too strong|Everybody would play the same type. Damage types stay at +40%.
Free Shots|Buff|Too weak|Many guns cost little or no energy already.
Spare Kit|Buff|Pointless|Useless if you don't own kits. Care Package gives everybody one.
Swarm|Debuff|Too messy|Two enemies at once would need a new battle system. Maybe later.
Quick Feet|Debuff|Pointless|Enemies already get where they want.
Repair Crew|Debuff|Pointless|The next enemy already starts with full health, so there is nothing to heal.
Low Ammo|Debuff|Unfair|Most limited guns have only 1 use. Half of 1 is nothing.
Grounded|Debuff|Pointless|Does nothing to mechs that can't jump or teleport anyway.
Heavy Legs|Debuff|Unfair|Many legs move only 1 tile, so those mechs could not move at all.
No Repairs|Debuff|Pointless|Does nothing to players without kits. Small Repairs replaces it.
Fog|Debuff|Annoying|Hiding health bars is not harder, just less fun.
Shorter turn timer|Debuff|Unfair|Hurts phone players and slow internet the most.'''.split('\n')]
G=[('Lasers and beams',17,43,57.5,1.0),('Missiles and rockets',21,53.5,71,.7),('Flamethrowers',11,30,65,.8),('Shotguns',19,59,97.5,.25),('Swords, saws, scythes',13,50,80,.5),('Cannons (with plasma)',18,27,48,1.0),('Machine guns',11,43.5,55,1.0),('Launchers',18,55.5,72.5,.65),('Harpoons',26,35,57,1.0),('Charges',18,35,44,1.0),('Drones',69,27,40,.75),('Pulling guns',25,55,75,.6),('Guns with 1 shot',141,45,75,.5),('Guns with 2 to 4 shots',87,36,70,.6),('Guns with 5+ shots',113,62,92.5,.3)]
wb=Workbook();hd=PatternFill('solid',fgColor='F3F3F3');wrap=Alignment(wrap_text=True,vertical='top');top=Alignment(vertical='top')
nm=[{r[0] for r in B},{r[0] for r in D}];
for r in B+D:
    for x in filter(None,[y.strip() for y in r[4].split(',')]):assert x in nm[0]|nm[1],(r[0],x)
assert len(nm[0])==len(B) and len(nm[1])==len(D) and not nm[0]&nm[1];print(len(B),len(D),len(C))
# make "never with" two-way
full={r[0]:[y.strip() for y in r[4].split(',') if y.strip()] for r in B+D}
for k in list(full):
    for x in full[k]:
        if k not in full[x]:full[x].append(k)
def sheet(ws,name,rows,color):
    ws.title=name;ws.append(['Name','What it does','Strength (1-3)','Your call','Kind','Never together with'])
    for r in rows:ws.append([r[0],r[1],int(r[2]),'Keep',r[3],', '.join(full[r[0]]) or None])
    n=len(rows)+1
    for c in ws[1]:c.fill=hd;c.font=Font(bold=True)
    for w,l in zip((150,330,110,90,120,300),'ABCDEF'):ws.column_dimensions[l].width=w/7
    for row in ws.iter_rows(min_row=2,max_row=n):
        for c in row:c.alignment=wrap if c.column_letter in 'BF' else top
        row[0].font=Font(bold=True)
    dv=DataValidation(type='list',formula1='"Keep,Change,Cut"',allow_blank=True);ws.add_data_validation(dv);dv.add(f'D2:D{n}')
    for v,cl in((1,'D9EAD3'),(2,'FFF2CC'),(3,'F4CCCC')):ws.conditional_formatting.add(f'C2:C{n}',CellIsRule(operator='equal',formula=[str(v)],fill=PatternFill('solid',bgColor=cl)))
    ws.conditional_formatting.add(f'D2:D{n}',CellIsRule(operator='equal',formula=['"Cut"'],fill=PatternFill('solid',bgColor='F4CCCC')));ws.conditional_formatting.add(f'D2:D{n}',CellIsRule(operator='equal',formula=['"Change"'],fill=PatternFill('solid',bgColor='FFF2CC')))
    ws.add_table(Table(displayName=name.split()[0]+'T',ref=f'A1:F{n}'));ws.freeze_panes='B2'
sheet(wb.active,'Buffs for you',B,0);sheet(wb.create_sheet(),'Debuffs',D,0)
ws=wb.create_sheet('Thrown out');ws.append(['Name','Was a','Problem','Why'])
for r in C:ws.append(r)
for c in ws[1]:c.fill=hd;c.font=Font(bold=True)
for w,l in zip((190,70,150,440),'ABCD'):ws.column_dimensions[l].width=w/7
for row in ws.iter_rows(min_row=2):
    for c in row:c.alignment=wrap
    row[0].font=Font(bold=True)
ws.add_table(Table(displayName='OutT',ref=f'A1:D{len(C)+1}'));ws.freeze_panes='A2'
ws=wb.create_sheet('Gun check');ws.append(['Best normal guns do about',98]);ws.append(['Boosted guns should stay under',125]);ws.append([])
ws.append(['Kind of gun','Best with buff','Verdict','Buff','Best now','Typical now','How many'])
for i,(n,k,m,bst,p) in enumerate(G,5):ws.append([n,f'=E{i}*(1+D{i})',f'=IF(B{i}>$B$2,"Too strong",IF(B{i}>=$B$1,"Worth a build",IF(B{i}>=65,"Fine as a bonus","Too weak")))',p,bst,m,k])
e=4+len(G)
for c in ws[4]:c.fill=hd;c.font=Font(bold=True)
for r in(1,2):ws.cell(r,1).font=Font(bold=True)
for i in range(5,e+1):
    ws.cell(i,2).number_format='0';ws.cell(i,4).number_format='0%';ws.cell(i,5).number_format='0';ws.cell(i,6).number_format='0'
for w,l in zip((230,110,130,70,80,95,90),'ABCDEFG'):ws.column_dimensions[l].width=w/7
ws.add_table(Table(displayName='GunT',ref=f'A4:G{e}'))
ws.cell(e+2,1,'Damage of one full volley, before upgrades and modules. Drones, harpoons and charges come on top of your guns, so they may be lower.').alignment=Alignment(wrap_text=False)
for g in G:print(g[0],round(g[3]*(1+g[4])))
wb.save('/mnt/user-data/outputs/tournament-buffs.xlsx')
