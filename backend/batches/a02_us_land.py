"""Phase A, batch 2 — United States land systems (8 entries).

Run from backend/:  .venv/Scripts/python batches/a02_us_land.py   (then `npm run data:library`)

Figures read on 2 Dec 2026 from:
  * OFFICIAL sources — the US Army's own Fact Files (army.mil/factfiles, read via the Internet Archive's 2013 snapshots
    because the live pages were retired), army.mil news articles, and the manufacturer's datasheet/page (Oshkosh Defense)
  * the Wikipedia article for each vehicle as the independent second source.
Every numeric spec cites both; disagreements are shown in `note`; single-source figures are left out of the spec table
(Abrams weight, Stryker dimensions, JLTV weight and engine, Wolverine bridge length …) and, where useful, mentioned in
the description with the source named.

Safety boundary: armour is described in general terms only (no protection levels against specific rounds), mine-clearing
equipment at overview level only, no positions or deployments.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "data" / "equipment" / "land"
READ = "2 Dec 2026"


def src(label, url, kind):
    return {"label": label, "url": url, "read": READ, "kind": kind}


def spec(label, value, refs, note=None):
    s = {"label": label, "value": value, "refs": refs}
    if note:
        s["note"] = note
    return s


def army_ff(name, path, stamp):
    return src(f"US Army Fact Files — {name} (archived {stamp[:4]})", f"https://web.archive.org/web/{stamp}/http://www.army.mil/factfiles/equipment/{path}.html", "official")


def wp(title):
    return src(f"Wikipedia — {title}", "https://en.wikipedia.org/wiki/" + title.replace(" ", "_"), "wikipedia")


US_ARMY = {"iso3": "USA", "service": "US Army", "role": "primary"}
NOTE_OTHERS = "Wikipedia lists other countries as users or customers; they mix current operators, past users and captured vehicles, so they are not shown until each is checked."

E = {}

# ───────────────────────────── M113 ─────────────────────────────
E["m113"] = {
    "sources": [army_ff("M113 Family of Vehicles", "tracked/m113", "20131006184001"), wp("M113 armored personnel carrier")],
    "subcategory": "APC",
    "status": "in-service",
    "enteredService": "1960",
    "imageAlt": "A tan M113 armoured personnel carrier on a snowy track, with soldiers standing in its open hatches.",
    "significance": "Air-transportable, air-droppable and able to swim, the M113 let commanders use armoured infantry in situations that heavier vehicles could not reach — and its simple box-shaped hull became the basis for a whole family of vehicles. Wikipedia estimates about 80,000 were built across all variants.",
    "description": [
        "The M113 entered US Army service in 1960 as an armoured personnel carrier: a tracked aluminium box that carried eleven soldiers, plus a driver and a commander, under armour. Because it could be flown in, dropped by parachute and could swim across water, it changed how and where mechanised infantry could be used.",
        "It was quickly adapted into other roles — command post, mortar carrier, cargo carrier and anti-tank missile vehicle among them. The 1964 M113A1 replaced the original petrol engine with a diesel, removing the risk of fuel-tank fires; the A2 (1979) improved suspension and cooling, and the A3 RISE package added a turbocharged engine, a new transmission, spall liners and mountings for extra armour.",
        "More than four decades after it first appeared the family was still in US Army service, and it has been used by many other armies.",
    ],
    "specs": [
        spec("Crew", "2", [0, 1]),
        spec("Passengers", "11", [0, 1], note="Wikipedia: 11–15 depending on version"),
        spec("Armour", "Aluminium alloy hull", [1]),
        spec("Engine", "Diesel; 212 hp on the M113A1", [0, 1], note="Wikipedia: Detroit Diesel 6V53T, 275 hp (later versions)"),
        spec("Entered service", "1960", [0, 1]),
    ],
    "armamentTypes": ["M2 .50 calibre machine gun (typical)"],
    "operators": [US_ARMY],
    "operatorsNote": NOTE_OTHERS,
    "variants": [
        {"name": "M113A1", "years": "1964", "note": "Diesel engine in place of the original petrol engine."},
        {"name": "M113A2", "years": "1979", "note": "Suspension and cooling improvements."},
        {"name": "M113A3 (RISE)", "note": "Turbocharged engine, new transmission, improved driver controls, external fuel tanks, spall liners and provision for add-on armour."},
        {"name": "Derivatives", "note": "Including the M577 command post carrier, M106 and M1064 mortar carriers, M548 cargo carrier and M901 Improved TOW Vehicle."},
    ],
    "milestones": [
        {"date": "1960", "text": "Enters US Army service."},
        {"date": "1964", "text": "M113A1 introduces a diesel engine."},
        {"date": "1979", "text": "M113A2 package of suspension and cooling improvements."},
    ],
    "related": ["bmp-1", "m2-bradley"],
    "lastVerified": READ,
}

# ───────────────────────────── M1 Abrams ─────────────────────────────
E["m1-abrams"] = {
    "sources": [army_ff("Abrams", "tracked/abrams", "20131115181622"), wp("M1 Abrams")],
    "subcategory": "MBT",
    "status": "in-service",
    "enteredService": "1980",
    "imageAlt": "A tan M1A2 SEPv3 Abrams tank on a dirt track, its long gun pointing to the left.",
    "significance": "The Abrams brought composite (“special”) armour and a gas-turbine engine to US tanks. It saw its first large-scale combat in the 1991 Gulf War and has been upgraded in stages ever since.",
    "description": [
        "The M1 Abrams has been the US Army’s main battle tank since 1980. Its four-person crew — commander, gunner, loader and driver — fights from a heavily armoured hull and turret, and it is powered by a 1,500 hp gas-turbine engine.",
        "The original M1 carried a 105 mm gun; from the M1A1 onward the Abrams mounts a 120 mm smoothbore gun, together with heavier armour, suspension improvements and protection against nuclear, biological and chemical contamination. The M1A2 added a commander’s independent thermal viewer, improved fire control and digital systems, and the System Enhancement Package (SEP) brought second-generation thermal sights and common Army command-and-control software.",
        "According to the Army’s fact file, the weight grew from about 61 short tons for the first M1 to about 69.5 short tons for the M1A2 SEP as armour and equipment were added.",
    ],
    "specs": [
        spec("Crew", "4", [0, 1]),
        spec("Length", "9.77 m (32 ft 0.5 in) with gun forward", [0, 1]),
        spec("Width", "3.66 m (12 ft)", [0, 1]),
        spec("Height", "2.44 m (8 ft)", [0, 1], note="Original M1: 2.37 m (7.79 ft)"),
        spec("Armour", "Composite (“special armour”)", [0, 1]),
        spec("Main armament", "120 mm smoothbore gun (M1A1 onward); 105 mm rifled gun (M1)", [0, 1]),
        spec("Engine", "AGT1500 gas turbine, 1,500 hp", [0, 1]),
        spec("Speed (road)", "67–72 km/h (42–45 mph), governed", [0, 1], note="Army: 45 mph (M1), 42 mph (M1A2 SEP)"),
        spec("Entered service", "1980", [0, 1]),
    ],
    "armamentTypes": ["120 mm M256 smoothbore gun (105 mm M68 on the M1)", ".50 calibre M2 heavy machine gun", "7.62 mm M240 machine guns"],
    "operators": [US_ARMY, {"iso3": "USA", "service": "US Marine Corps", "role": "former", "notes": "The Marine Corps began divesting its Abrams tanks in 2020 (Wikipedia)"}],
    "operatorsNote": NOTE_OTHERS,
    "variants": [
        {"name": "M1 / IPM1", "years": "1980", "note": "105 mm rifled gun."},
        {"name": "M1A1", "note": "120 mm smoothbore gun, increased armour, suspension improvements and NBC protection."},
        {"name": "M1A1D", "note": "M1A1 with an integrated computer and far-target designation."},
        {"name": "M1A2", "note": "Commander’s independent thermal viewer, improved commander’s weapon station, navigation equipment, digital data architecture and improved fire control."},
        {"name": "M1A2 SEP", "note": "System Enhancement Package: second-generation thermal sensors, thermal management and the Army’s common command-and-control software."},
    ],
    "milestones": [
        {"date": "1980", "text": "Enters US Army service."},
        {"date": "1991", "text": "First large-scale combat use, in the Gulf War."},
    ],
    "combatHistory": [{"conflict": "Gulf War", "years": "1991", "summary": "First large-scale combat use of the Abrams.", "refs": [1]}],
    "images": [{"key": "abrams-1991", "commons": "M1A1 Abrams National Victory Celebration.jpg",
                "alt": "An M1A1 Abrams tank driving in the National Victory Celebration parade in Washington, 1991.",
                "matchNote": "Commons title identifies an M1A1 Abrams in the 1991 National Victory Celebration."}],
    "related": ["m2-bradley", "m104-wolverine", "assault-breacher-vehicle", "leopard-2"],
    "lastVerified": READ,
}

# ───────────────────────────── M2 Bradley ─────────────────────────────
E["m2-bradley"] = {
    "sources": [army_ff("Bradley Fighting Vehicle (M2A3/M3A3)", "tracked/bradley", "20131202054553"), wp("M2 Bradley")],
    "subcategory": "IFV",
    "status": "in-service",
    "enteredService": "1981",
    "imageAlt": "An early M2A1 Bradley fighting vehicle on sand in Saudi Arabia in 1990, with two crew in the turret.",
    "significance": "The Bradley carries an infantry squad into battle alongside Abrams tanks and supports the soldiers with its own weapons once they dismount; the M3 cavalry version scouts and screens ahead of the main force.",
    "description": [
        "The Bradley Fighting Vehicle entered US Army service in 1981 in two versions: the M2 infantry fighting vehicle, which carries a squad of six soldiers in the back, and the M3 cavalry fighting vehicle, used for reconnaissance, security and flank guard with two scouts.",
        "Its two-person turret mounts a 25 mm Bushmaster cannon, a 7.62 mm machine gun and a launcher for TOW anti-tank missiles. The M2A3/M3A3 standard added second-generation thermal sights for both gunner and commander — allowing the commander to find a target and hand it to the gunner — plus digital command-and-control and GPS navigation.",
        "Bradleys have been used in the Gulf War, the Iraq War and, supplied by the United States, in the Russo-Ukrainian War.",
    ],
    "specs": [
        spec("Crew", "3", [0, 1]),
        spec("Passengers", "6 (M2A3); 2 (M3A3 cavalry)", [0, 1], note="Wikipedia: 7 in M2A2 ODS, M2A3 and M2A4"),
        spec("Weight", "30.4 t (67,000 lb) combat loaded", [0, 1], note="Army: 50,000 lb (22.7 t) unloaded; Wikipedia gives 27.6 short tons (25 t)"),
        spec("Length", "6.45 m (21 ft 2 in)", [0, 1], note="Wikipedia: 21.49 ft (6.55 m)"),
        spec("Width", "3.61 m (11 ft 10 in) with armour tiles", [0, 1]),
        spec("Height", "3.6 m (11 ft 10 in)", [0, 1], note="Wikipedia: 9.78 ft (2.98 m) — probably measured to a different point"),
        spec("Main armament", "25 mm M242 Bushmaster cannon", [0, 1]),
        spec("Secondary armament", "TOW anti-tank missile launcher; 7.62 mm M240C machine gun", [0, 1]),
        spec("Engine", "Cummins VTA-903T diesel, 600 hp", [0, 1]),
        spec("Range (road)", "400 km (250 mi)", [0, 1], note="Wikipedia: 300 mi (480 km)"),
        spec("Entered service", "1981", [0, 1]),
    ],
    "operators": [US_ARMY],
    "operatorsNote": NOTE_OTHERS,
    "variants": [
        {"name": "M2 (infantry)", "note": "Carries an infantry squad; closes with the enemy by fire and manoeuvre."},
        {"name": "M3 (cavalry)", "note": "Reconnaissance, security and flank-guard version carrying two scouts."},
        {"name": "M2A3 / M3A3", "note": "Second-generation thermal sights for gunner and commander, digital command and control, GPS and inertial navigation."},
    ],
    "milestones": [{"date": "1981", "text": "Enters US Army service."}],
    "related": ["m1-abrams", "bmp-1", "cv90"],
    "lastVerified": READ,
}

# ───────────────────────────── Stryker ─────────────────────────────
E["stryker"] = {
    "sources": [army_ff("Stryker", "wheeled/stryker", "20131130224339"), wp("Stryker")],
    "subcategory": "APC",
    "status": "in-service",
    "enteredService": "May 2002",
    "imageAlt": "A green eight-wheeled Stryker infantry carrier with a remote weapon station on its roof.",
    "significance": "Stryker was fielded to equip brigades that can be flown into a theatre by large transport aircraft and moved within it by C-130, and that can manoeuvre more easily than tracked armour in close and urban terrain.",
    "description": [
        "Stryker is an eight-wheeled armoured vehicle family that equips the US Army’s Stryker Brigade Combat Teams. It entered service in May 2002, and its design is derived from the Canadian LAV III.",
        "The basic version, the Infantry Carrier Vehicle, carries a nine-soldier infantry or engineer squad. Other configurations share the same chassis: reconnaissance, mortar carrier, commander’s vehicle, fire support, engineer squad, medical evacuation, anti-tank guided missile and nuclear-biological-chemical reconnaissance vehicles, plus a Mobile Gun System.",
        "Protection comes from the vehicle’s integral armour, which can be supplemented with add-on armour kits. Stryker vehicles were deployed to the Iraq War from November 2003.",
    ],
    "specs": [
        spec("Configuration", "8×8 wheeled", [0, 1]),
        spec("Passengers", "9 (infantry or engineer squad)", [0, 1]),
        spec("Weight", "17.2 t (19 short tons)", [0, 1], note="Wikipedia: 16.47 t (Infantry Carrier Vehicle)"),
        spec("Armour", "Integral armour, with add-on armour kits", [0, 1]),
        spec("Speed (road)", "97+ km/h (60+ mph)", [0, 1]),
        spec("Range (road)", "480+ km (300+ mi)", [0, 1], note="Wikipedia: 500 km"),
        spec("Entered service", "May 2002", [0, 1]),
    ],
    "operators": [US_ARMY],
    "operatorsNote": NOTE_OTHERS,
    "variants": [
        {"name": "Infantry Carrier Vehicle (ICV)", "note": "The base version, carrying a nine-soldier squad."},
        {"name": "ICV configurations", "note": "Reconnaissance, mortar carrier, commander’s vehicle, fire support, engineer squad, medical evacuation, anti-tank guided missile and NBC reconnaissance vehicles."},
        {"name": "Mobile Gun System (MGS)", "note": "Version armed with a 105 mm gun."},
    ],
    "milestones": [
        {"date": "Feb 2002", "text": "First systems delivered."},
        {"date": "May 2002", "text": "Enters US Army service."},
    ],
    "images": [{"key": "stryker-top", "commons": "M1126 Stryker top close.jpg",
                "alt": "Close view from above of an M1126 Stryker infantry carrier, showing its roof hatches and weapon station.",
                "matchNote": "Commons title identifies an M1126 Stryker."}],
    "related": ["boxer", "m113"],
    "lastVerified": READ,
}

# ───────────────────────────── HEMTT ─────────────────────────────
E["hemtt"] = {
    "sources": [src("Oshkosh Defense — HEMTT A4 M977A4 cargo truck datasheet (2015)", "https://oshkoshdefense.com/wp-content/uploads/2018/12/17311_HEMTT-A4-Cargo_LowRes_4.29.2015.pdf", "official"),
                army_ff("Heavy Expanded Mobility Tactical Trucks", "wheeled/hemtt", "20131119183644"), wp("Heavy Expanded Mobility Tactical Truck")],
    "subcategory": "logistics",
    "status": "in-production",
    "enteredService": "1982",
    "imageAlt": "A line of tan HEMTT heavy trucks with load-handling flatracks on a gravel area.",
    "significance": "The US Army itself calls the HEMTT the backbone of its logistics: cargo, fuel, recovery and load-handling versions carry the ammunition, fuel and parts that let armoured units operate far from ports and railheads.",
    "description": [
        "The Heavy Expanded Mobility Tactical Truck is an eight-wheel-drive family of 10-ton-class trucks built by Oshkosh and in US Army service since 1982. It was designed to resupply combat vehicles and weapon systems across rough country, in any climate where the Army operates.",
        "The family includes cargo trucks with a loading crane, a 2,500-gallon fuel tanker, a tractor, a wrecker for recovering vehicles, and a load-handling version that picks up and sets down whole flatrack cargo beds on its own. The trucks can be carried by C-130 aircraft and ford water about 1.2 m deep.",
        "The current A4 version has a 500 hp engine, an armour-ready cab, anti-lock brakes and air suspension.",
    ],
    "specs": [
        spec("Crew", "2", [0, 1]),
        spec("Configuration", "8×8", [0, 1]),
        spec("Weight", "18,943 kg (41,762 lb) kerb (M977A4)", [0, 2], note="Wikipedia: 42,500 lb unladen"),
        spec("Payload", "9,780 kg (21,561 lb) (M977A4)", [0, 2], note="Wikipedia: rated at 10 short tons"),
        spec("Length", "10.39 m (409 in) (M977A4)", [0, 2], note="Army fact file (A0/A2 cargo): 401 in"),
        spec("Width", "2.44 m (96 in)", [0, 1]),
        spec("Height", "3.0 m (118 in) over the spare tyre (M977A4)", [0, 2]),
        spec("Engine", "Caterpillar C15 diesel, 500 hp (A4)", [0, 2], note="Wikipedia: 515 hp; Army fact file (earlier models): 445 or 450 hp"),
        spec("Speed (road)", "100 km/h (62 mph)", [0, 2]),
        spec("Range (road)", "483 km (300 mi)", [0, 1]),
        spec("Fording", "1.22 m (48 in)", [0, 1]),
        spec("Entered service", "1982", [1, 2]),
    ],
    "operators": [US_ARMY],
    "operatorsNote": NOTE_OTHERS,
    "variants": [
        {"name": "M977 / M985 cargo", "note": "Cargo trucks with a materiel-handling crane."},
        {"name": "M978 tanker", "note": "2,500-gallon fuel tanker."},
        {"name": "M983 tractor", "note": "Tractor for semi-trailers."},
        {"name": "M984 wrecker", "note": "Recovery vehicle."},
        {"name": "Load Handling System (LHS)", "note": "Self-loads and unloads demountable flatrack cargo beds."},
        {"name": "A4 generation", "note": "500 hp Caterpillar C15 engine, armour-ready cab, anti-lock brakes and air-ride suspension."},
    ],
    "milestones": [{"date": "1982", "text": "Enters US Army service."}],
    "images": [{"key": "hemtt-m978-1984", "commons": "M978 tactical fuel truck (1984).JPEG",
                "alt": "An early HEMTT M978 fuel tanker truck in 1984.",
                "matchNote": "Commons title identifies an M978 tactical fuel truck, a HEMTT variant."}],
    "related": ["jltv"],
    "lastVerified": READ,
}

# ───────────────────────────── JLTV ─────────────────────────────
E["jltv"] = {
    "sources": [src("US Army — First Joint Light Tactical Vehicles rolling to the field (Dec 2018)", "https://www.army.mil/article/215402/first_joint_light_tactical_vehicles_rolling_to_the_field", "official"),
                src("Oshkosh Defense — JLTV", "https://oshkoshdefense.com/vehicles/light-tactical-vehicles/jltv/", "official"), wp("Joint Light Tactical Vehicle")],
    "subcategory": "logistics",
    "status": "in-production",
    "enteredService": "Jan 2019",
    "imageAlt": "A tan Oshkosh L-ATV light tactical vehicle with a roof-mounted weapon station, mountains behind it.",
    "summary": "A protected light vehicle selected to replace many of the US Army’s and Marine Corps’ Humvees.",
    "significance": "The JLTV was designed to restore the payload and performance that light tactical vehicles had lost when protection was added during recent conflicts, and was the first such vehicle built from the start for modern battlefield networks.",
    "description": [
        "The Joint Light Tactical Vehicle is a protected light vehicle for the US Army and Marine Corps, built by Oshkosh Defense and intended to replace many of the High Mobility Multipurpose Wheeled Vehicles (Humvees). The first unit, an armoured brigade of the 3rd Infantry Division, began receiving its vehicles in January 2019.",
        "It comes in two-seat and four-seat versions and four mission packages: General Purpose, Close Combat Weapons Carrier, Heavy Guns Carrier and Utility. An independent suspension that adjusts its ride height helps it cross rough ground and fit into transport aircraft, helicopters and ships.",
        "In late 2018 the Army expected to buy 49,099 vehicles and the Marine Corps more than 9,000.",
    ],
    "specs": [
        spec("Payload", "2,313 kg (5,100 lb) two-door; 1,588 kg (3,500 lb) four-door", [1, 2]),
        spec("Entered service", "Jan 2019", [0, 2]),
    ],
    "operators": [US_ARMY, {"iso3": "USA", "service": "US Marine Corps", "role": "operator"}],
    "operatorsNote": NOTE_OTHERS,
    "variants": [
        {"name": "M1278 Heavy Guns Carrier", "note": "Four-seat mission package for heavier weapons."},
        {"name": "M1279 Utility", "note": "Two-seat version with a cargo bed."},
        {"name": "M1280 General Purpose", "note": "Four-seat general-purpose version."},
        {"name": "M1281 Close Combat Weapons Carrier", "note": "Four-seat version for anti-armour teams."},
    ],
    "milestones": [
        {"date": "Dec 2018", "text": "Army review approves fielding to the first unit."},
        {"date": "Jan 2019", "text": "1st Armored Brigade Combat Team, 3rd Infantry Division begins receiving the first JLTVs."},
    ],
    "quantities": [{"kind": "number_planned", "value": "49,099 (US Army) and 9,000+ (US Marine Corps)", "asOf": "Dec 2018", "ref": 0}],
    "related": ["hemtt"],
    "lastVerified": READ,
}

# ───────────────────────────── M104 Wolverine ─────────────────────────────
E["m104-wolverine"] = {
    "milestone": "First production vehicles delivered by 2003",
    "sources": [src("US Army — Anniston Army Depot to reset Wolverines (2011)", "https://www.army.mil/article/63796/anniston_army_depot_to_reset_wolverines", "official"), wp("M104 Wolverine")],
    "subcategory": "engineering",
    "imageAlt": "An M104 Wolverine on a concrete pad, its folded bridge carried flat on top of an Abrams tank hull.",
    "significance": "Rivers, ditches and damaged bridges remain obstacles for armoured units. The Wolverine lets the heaviest vehicles cross gaps without waiting for engineers to build a bridge.",
    "description": [
        "The M104 Wolverine is an armoured bridge-layer built on an M1A2 Abrams tank chassis and hull, with a bridge in place of the turret. The Army notes that it is the only bridge system in its inventory to lay its bridge horizontally, sliding it out in front of the vehicle rather than unfolding it in a scissor motion — which keeps the operation lower and harder to see from a distance.",
        "The bridge is carried in two stacked sections. At the gap, the vehicle anchors itself, joins the sections, extends the bridge across and sets it down; afterwards it drives across and recovers the bridge from the far side. Wikipedia describes the bridge (the German-designed Leguan) as 26 m long and able to carry a 70-ton vehicle.",
        "According to Wikipedia, the Army received 44 Wolverines before production ended in 2003, far fewer than the 465 once planned; the Joint Assault Bridge was later developed as a further armoured bridge system.",
    ],
    "specs": [
        spec("Configuration", "M1A2 Abrams chassis and hull with a bridge in place of the turret", [0, 1]),
        spec("Bridge", "Laid horizontally in front of the vehicle, not scissor-folded", [0, 1]),
    ],
    "operators": [US_ARMY],
    "operatorsNote": "Used by US Army engineer units.",
    "milestones": [
        {"date": "2003", "text": "Production ends after 44 vehicles delivered to the Army (Wikipedia)."},
        {"date": "2009", "text": "Wolverines fielded in Southwest Asia."},
        {"date": "2011", "text": "Anniston Army Depot begins resetting Wolverines returned from service."},
    ],
    "related": ["m1-abrams", "assault-breacher-vehicle"],
    "lastVerified": READ,
}

# ───────────────────────────── Assault Breacher Vehicle ─────────────────────────────
E["assault-breacher-vehicle"] = {
    "sources": [src("US Army — Anniston completes first ABV production run for Marines (Mar 2012)", "https://www.army.mil/article/74809/anniston_completes_first_abv_production_run_for_marines", "official"), wp("Assault Breacher Vehicle")],
    "subcategory": "engineering",
    "status": "in-service",
    "enteredService": "2009",
    "manufacturer": "Anniston Army Depot (with US Marine Corps Systems Command)",
    "milestone": "First combat use Dec 2009",
    "summary": "A combat engineering vehicle on an Abrams chassis, fitted with a mine plough and line-charge launchers for clearing lanes through obstacles.",
    "imageAlt": "An Assault Breacher Vehicle pushing a wide plough through earth at the edge of a forest.",
    "significance": "The ABV was developed by the US Marine Corps together with Anniston Army Depot — an unusual depot-led programme that, according to the Army, went from concept to a mission-ready vehicle in about five years.",
    "description": [
        "The Assault Breacher Vehicle is a tracked combat engineer vehicle built on an M1 Abrams tank chassis with a new, specially designed turret. Its job is to open lanes through minefields and other complex obstacles so that the rest of a force can move through them.",
        "It does this with two kinds of equipment: a mine plough at the front and line-charge launchers. The Marine Corps developed the vehicle with Anniston Army Depot in Alabama, which built six test vehicles between 2002 and 2007 before starting full production in November 2007.",
        "The first ABVs saw combat in December 2009 and were used in Afghanistan. The Army has since adopted the vehicle as well.",
    ],
    "specs": [
        spec("Configuration", "M1 Abrams tank chassis with a new turret, a mine plough and line-charge launchers", [0, 1]),
        spec("Entered service", "2009", [0, 1], note="Army: first combat use in December 2009"),
    ],
    "operators": [US_ARMY, {"iso3": "USA", "service": "US Marine Corps", "role": "former", "years": "2009–c. 2023", "notes": "Years from Wikipedia"}],
    "operatorsNote": "Developed for the US Marine Corps and later adopted by the US Army.",
    "milestones": [
        {"date": "2002", "text": "First of six test vehicles built at Anniston Army Depot (2002–2007)."},
        {"date": "Nov 2007", "text": "Full production begins on 52 vehicles ordered by the Marine Corps."},
        {"date": "Dec 2009", "text": "First combat use."},
        {"date": "16 Feb 2012", "text": "Final vehicle of the first production run for the Marine Corps completed."},
    ],
    "related": ["m1-abrams", "m104-wolverine"],
    "lastVerified": READ,
}


def main() -> None:
    for slug, upd in E.items():
        path = ROOT / f"{slug}.json"
        e = json.loads(path.read_text(encoding="utf-8"))
        e.update(upd)
        e["origin"] = ["USA"]
        path.write_text(json.dumps(e, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"updated {slug}: {len(upd['specs'])} specs, {len(upd['sources'])} sources")


if __name__ == "__main__":
    main()
