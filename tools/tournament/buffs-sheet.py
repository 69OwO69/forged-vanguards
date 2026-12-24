from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.worksheet.table import Table
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
B=[l.split('|') for l in '''Mixed Fire|35% more damage if your last hit was a different type|2|Damage type|Solo Type, Purist
Purist|+25% damage if all your guns are the same type|2|Damage type|Solo Type, Mixed Fire, Rainbow
Rainbow|+25% damage if you carry all 3 damage types|2|Damage type|Purist
Laser Show|Lasers and beams do 100% more damage|2|Weapon kind|Old School
Old School|Cannons and plasma guns do 100% more damage|2|Weapon kind|Laser Show
Missile Rain|Missiles, rockets and launchers do 60% more damage|2|Weapon kind|Heat is weak
Flame On|Flamethrowers do 100% more damage|2|Weapon kind|Heat is weak
Buckshot|Shotguns do 25% more damage|2|Weapon kind|Close Guard
Blade Master|Melee weapons (swords, saws, axes, hammers, scythes) do 40% more damage|2|Weapon kind|Close Guard
Bullet Hose|Machine guns, shredders and needle blasters do 30% more damage|2|Weapon kind|Physical is weak, Thick Skin, Bullet Storm
Drone Swarm|Drones do 75% more damage|3|Weapon kind|Drone Jammer, Thick Skin
Big Boots|Stomps do 75% more damage|2|Weapon kind|Physical is weak, Close Guard
Magnet Storm|Guns that pull do 50% more damage|1|Weapon kind|Anchored
Heavy Hitters|Guns with 1 shot do 60% more damage (not melee)|2|How you shoot|Bullet Shield, Damage Cap
Burst Fire|Guns with 2 to 4 shots do 60% more damage|2|How you shoot|
Bullet Storm|Guns with 5 or more shots do 30% more damage|2|How you shoot|Bullet Hose
Close Combat|+30% damage from 1 or 2 tiles away|2|How you shoot|Close Guard
Sniper|+40% damage from 5 or more tiles away|2|How you shoot|Long Guard
Long Reach|All your guns reach 1 tile further|2|How you shoot|Long Arms
Item of the Week|3 chosen guns that few people use do 60% more damage|1|How you shoot|
Underdogs|Guns that are not Mythic do 50% more damage|2|How you shoot|Common Ground
Fever|Heat guns heat enemies up 40% more|2|Heat and energy|Cold Blooded
Boiling Point|+40% damage to enemies above 75% heat|2|Heat and energy|Cold Blooded
Meltdown|An overheated enemy always loses its whole turn|2|Heat and energy|Cold Blooded
Heat Wave|Enemies gain 25 heat every turn|2|Heat and energy|Cold Blooded
Burn|Heat hits burn for 15 damage, 2 turns long|2|Heat and energy|Heat is weak
Short Circuit|You drain 40% more energy|2|Heat and energy|Energy is weak
Blackout|+40% damage to enemies below 25% energy|2|Heat and energy|
Weak Cells|Enemies get back 50% less energy|2|Heat and energy|
Crusher|Physical hits break 3 extra armor|2|Heat and energy|Physical is weak
Warm Up|+6% damage every turn against the same enemy, up to +30%|2|Smart play|
Combo|Your second hit in the same turn does 40% more damage|2|Smart play|Cold Start
Finisher|+50% damage to enemies under 30% health|2|Smart play|Damage Cap
Opener|Your first hit on each enemy does double damage|2|Smart play|Glass Dome, Bullet Shield, Damage Cap
Drumbeat|Every 4th attack does double damage|2|Smart play|Damage Cap, Slippery
Comeback|+40% damage while you are under 35% health|2|Smart play|
Snowball|+4% damage for every kill, up to +40%|2|Smart play|
Full Throttle|+30% damage while your heat is above 60%|2|Smart play|Hot Zone
Featherweight|+30% damage if your mech weighs less than 800 kg|2|Your mech|Weight Limit
Less is More|+8% damage for every empty gun slot|2|Your mech|Broken Slots
Glass Mech|+40% damage, but you have 30% less health|2|Your mech|Thick Plates, Worn Out
Thick Plates|You have 30% more health|2|Stay alive|Worn Out, Glass Mech
Guardian|+12 to all your resistances|2|Stay alive|Thin Armor, Piercing
Shield Up|The first hit of every enemy does nothing to you|3|Stay alive|Opening Strike
Thorns|50% of the damage you take goes back to the enemy|1|Stay alive|
Repair Bot|Every kill heals 8% of your health|3|Stay alive|Last Word
Second Wind|The first time you would die, you keep 25% health|2|Stay alive|
Vampire Guns|You heal 8% of the damage you do|2|Stay alive|Acid Rain
Care Package|You get a repair kit (25% health) after every boss|2|Stay alive|Small Repairs
Ice Cold|You cool 40% more|2|Fuel|Rusty Coolers
Cool Guns|Your guns make 40% less heat|2|Fuel|Hot Zone
Full Tank|40% more energy, and you get it back 40% faster|2|Fuel|Weak Batteries
Recharge|Every kill fills your energy and ammo|2|Fuel|Weak Batteries
Reload|Guns with limited uses come back after every kill|2|Fuel|
Bonus Turn|You get 1 extra action every 3rd turn|3|Fuel|Extra Turn, Double Time'''.split('\n')]
D=[l.split('|') for l in '''Big Mechs|Enemies have 25% more health|1|Size|Heavy Mechs, Colossal Mechs
Heavy Mechs|Enemies have 50% more health|2|Size|Big Mechs, Colossal Mechs
Colossal Mechs|Enemies have double health|3|Size|Big Mechs, Heavy Mechs, Royal Bosses
Royal Bosses|Bosses have 75% more health|2|Size|Colossal Mechs
Fast Growth|Enemies get stronger 50% faster with every kill|3|Size|
Boss Rush|A boss comes every 4 enemies instead of every 5|2|Size|
Extra Turn|Enemies get 1 more action every turn|3|Turns|Double Time, Bonus Turn
Double Time|Enemies get 1 more action every 2nd turn|2|Turns|Extra Turn, Bonus Turn
Ambush|Every new enemy goes first|1|Turns|Cold Start
Cold Start|You only have 1 action in the first turn of each fight|2|Turns|Ambush, Combo
Short Temper|Enemies get angry after 6 turns instead of 10|2|Turns|
Bullet Shield|Enemies start with a shield that eats your first 5 bullets|2|Defence|Glass Dome, Heavy Hitters, Opener
Glass Dome|Your first attack every turn does half damage|3|Defence|Bullet Shield, Opener
Hardened|Enemies get +15 to all resistances|2|Defence|Reactive Armor
Reactive Armor|Enemies get +5 resistance to the type that hit them, up to +25|2|Defence|Hardened
Thick Skin|Attacks that do less than 30 damage do half|2|Defence|Drone Swarm, Bullet Hose
Damage Cap|One attack can take at most 20% of an enemy's health|2|Defence|Heavy Hitters, Finisher, Opener, Drumbeat
Slippery|Every 4th attack on an enemy misses|2|Defence|Drumbeat
Regrowth|Enemies heal 5% every turn|2|Defence|Second Life
Last Stand|Every enemy survives once with 1 health|1|Defence|Second Life
Second Life|Every enemy comes back once with 25% health|2|Defence|Last Stand, Regrowth
Close Guard|Enemies take 30% less damage from 1 or 2 tiles away|2|Defence|Long Guard, Close Combat, Blade Master, Big Boots, Buckshot
Long Guard|Enemies take 30% less damage from 5 or more tiles away|2|Defence|Close Guard, Sniper
Cold Blooded|Enemies cool twice as much|2|Defence|Fever, Boiling Point, Meltdown, Heat Wave
Anchored|Enemies can't be pushed or pulled. If you hook one, you get pulled to them instead|1|Defence|Magnet Storm
Sharp Guns|Enemies do 25% more damage|2|Attack|Glass Cannons
Glass Cannons|Enemies do 60% more damage but have 25% less health|2|Attack|Sharp Guns
Rage|Enemies do 10% more damage every turn they live, up to +60%|2|Attack|
Revenge|Enemies do 60% more damage under 30% health|1|Attack|
Long Arms|Enemy guns reach 1 tile further|1|Attack|Long Reach
Opening Strike|Every enemy's first hit does double damage|2|Attack|Shield Up
Armor Eater|Every hit takes 2 of your resistance until that enemy dies|2|Attack|Piercing
Piercing|Enemies ignore half of your resistance|2|Attack|Armor Eater, Thin Armor, Guardian
Vampires|Enemies heal 30% of the damage they do|2|Attack|
Extra Drone|Every enemy brings a drone|2|Attack|
Hot Shots|Enemy hits give you 12 heat|2|Attack|Heat Leak, Hot Zone
Static|Enemy hits drain 10 of your energy|2|Attack|Weak Batteries
Slow Burn|Enemy hits burn you for 10 damage, 2 turns long|2|Attack|
Last Word|A dying enemy hits you for 40 damage|2|Attack|Repair Bot
Hot Zone|Your guns make 40% more heat|2|On you|Cool Guns, Heat Leak, Hot Shots, Full Throttle
Heat Leak|You gain 12 heat every turn|2|On you|Hot Zone, Hot Shots
Rusty Coolers|You cool 35% less|2|On you|Ice Cold
Hot Seat|Overheating also costs 8% of your health|1|On you|
Weak Batteries|You get back 30% less energy|2|On you|Full Tank, Recharge, Static
Weapon Tax|Every time you fire, it costs 5 more energy|1|On you|
Thin Armor|Your resistances are halved|2|On you|Guardian, Piercing
Worn Out|You have 20% less health|2|On you|Thick Plates, Glass Mech
Acid Rain|You lose 2% health every turn|2|On you|Vampire Guns
Small Repairs|You are repaired half as much after a boss|1|On you|Care Package
Jammed|You can't fire the same gun two turns in a row|3|On you|Solo Type
Solo Type|Using the same damage type twice in a row does 30% less|2|On you|Jammed, Mixed Fire, Purist
Drone Jammer|Your drones don't work|2|On you|Drone Swarm
Weight Limit|Your mech can weigh at most 850 kg|2|Your mech|Featherweight
Broken Slots|2 of your gun slots are closed|2|Your mech|Less is More
Common Ground|You can bring at most 2 Mythic guns|2|Your mech|Underdogs
No Twins|You can bring every gun only once|1|Your mech|'''.split('\n')]
C=[l.split('|') for l in '''Hooked|Buff|Pointless|Harpoons are weak and you only get one. Your call.
Ram Raid|Buff|Pointless|The same with charges.
Light Feet|Buff|Pointless|Moving costs an action, so you would rather shoot. Your call.
Leech|Buff|Too weak|Only helped energy guns that drain, and not much.
Wall Slam|Buff|Pointless|Only worked when an enemy already stood next to the wall.
Deep Pockets|Buff|Too weak|1 extra use in a whole run is nothing. Reload now brings those guns back after every kill.
Boom|Buff|Double|Launchers fire rockets, so they are part of Missile Rain now.
Power Surge, Inferno, Iron Fist|Buff|Double|The weekly damage type roll does this already.
Weak Energy, Weak Heat, Weak Physical|Debuff|Double|The weekly damage type roll does this already.
Shifters, All Elite|Debuff|Don't fit|There are no immune enemies any more.
Big Batteries|Debuff|Pointless|Does nothing to you unless you play energy.
Small Tank|Debuff|Pointless|Does nothing to mechs that hardly use energy.
Kickback|Debuff|Pointless|Being pushed back even helps long range mechs.
Lucky Shot|Buff|Unfair|Luck should not decide who wins. Drumbeat does the same without luck.
Head Start|Buff|Pointless|Only helps against the very first enemy.
Double Ability|Buff|Pointless for now|Only 2 torsos have an ability. Bring it back once every Mythic torso has one.
Overload|Buff|Too weak|10 energy is tiny next to about 190. Short Circuit replaces it.
Top Heavy, Side Arms|Buff|Too broad|Everybody uses top and side guns.
Free Shots|Buff|Too weak|Many guns cost little or no energy already.
Spare Kit|Buff|Pointless|Useless without kits. Care Package gives everybody one.
Swarm|Debuff|Too messy|Two enemies at once needs a new battle system. Maybe later.
Quick Feet|Debuff|Pointless|Enemies already get where they want.
Repair Crew|Debuff|Pointless|The next enemy already starts with full health.
Low Ammo|Debuff|Unfair|Most limited guns have 1 use. Half of 1 is nothing.
Grounded|Debuff|Pointless|Does nothing to mechs that can't jump or teleport.
Heavy Legs|Debuff|Unfair|Many legs move only 1 tile, so they could not move at all.
No Repairs|Debuff|Pointless|Does nothing without kits. Small Repairs replaces it.
Fog|Debuff|Annoying|Hiding health bars is not harder, just less fun.
Shorter turn timer|Debuff|Unfair|Hurts phone players and slow internet the most.'''.split('\n')]
G=[('Lasers and beams',82,32,50,1.0),('Missiles, rockets, launchers',66,57,74,.6),('Flamethrowers',17,37,52,1.0),('Shotguns',19,59,98,.25),('Melee weapons',39,58,93,.4),('Machine guns, shredders',24,49,85,.3),('Drones',69,27,40,.75),('Guns that pull',19,58,78,.5),('Guns with 1 shot',107,43,68,.6),('Guns with 2 to 4 shots',87,36,70,.6),('Guns with 5+ shots',113,62,92,.3),('Guns from 1-2 tiles',225,46,84,.3),('Guns from 5+ tiles',142,50,80,.4),('Guns that are not Mythic',260,42,70,.5)]
TY={'Heat is weak','Energy is weak','Physical is weak'}
wb=Workbook();hd=PatternFill('solid',fgColor='F3F3F3');wrap=Alignment(wrap_text=True,vertical='top');top=Alignment(vertical='top')
nm=[{r[0] for r in B},{r[0] for r in D}];
for r in B+D:
    for x in filter(None,[y.strip() for y in r[4].split(',')]):assert x in nm[0]|nm[1]|TY,(r[0],x)
assert len(nm[0])==len(B) and len(nm[1])==len(D) and not nm[0]&nm[1];print(len(B),len(D),len(C))
# make "never with" two-way
full={r[0]:[y.strip() for y in r[4].split(',') if y.strip()] for r in B+D}
for k in list(full):
    for x in full[k]:
        if x in full and k not in full[x]:full[x].append(k)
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
sheet(wb.active,'Buffs',B,0);sheet(wb.create_sheet(),'Debuffs list',D,0)
ws=wb.create_sheet('Removed');ws.append(['Name','Was a','Problem','Why'])
for r in C:ws.append(r)
for c in ws[1]:c.fill=hd;c.font=Font(bold=True)
for w,l in zip((190,70,150,440),'ABCD'):ws.column_dimensions[l].width=w/7
for row in ws.iter_rows(min_row=2):
    for c in row:c.alignment=wrap
    row[0].font=Font(bold=True)
ws.add_table(Table(displayName='OutT',ref=f'A1:D{len(C)+1}'));ws.freeze_panes='A2'
ws=wb.create_sheet('Gun numbers');ws.append(['A strong Mythic gun does about',98]);ws.append(['Boosted guns should stay under',125]);ws.append([])
ws.append(['Kind of gun','Strong one with buff','Verdict','Buff','Strong one now','Typical one now','How many'])
for i,(n,k,m,bst,p) in enumerate(G,5):ws.append([n,f'=E{i}*(1+D{i})',f'=IF(B{i}>$B$2+7,"Too strong",IF(B{i}>=$B$1,"Worth a build",IF(B{i}>=65,"Fine as a bonus","Too weak")))',p,bst,m,k])
e=4+len(G)
for c in ws[4]:c.fill=hd;c.font=Font(bold=True)
for r in(1,2):ws.cell(r,1).font=Font(bold=True)
for i in range(5,e+1):
    ws.cell(i,2).number_format='0';ws.cell(i,4).number_format='0%';ws.cell(i,5).number_format='0';ws.cell(i,6).number_format='0'
for w,l in zip((230,150,130,70,120,120,90),'ABCDEFG'):ws.column_dimensions[l].width=w/7
ws.add_table(Table(displayName='GunT',ref=f'A4:G{e}'))
ws.cell(e+2,1,'Damage of one attack, before upgrades and modules. A strong one beats 9 out of 10 of its kind. Guns with limited uses get half of a gun buff. Melee may go a bit over 125, because it only reaches 1 tile. Drones fire on top of your guns.').alignment=Alignment(wrap_text=False)
for g in G:print(g[0],round(g[3]*(1+g[4])))
wb.save('/tmp/tournament-v2.xlsx')
