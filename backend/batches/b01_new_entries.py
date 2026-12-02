"""Phase B, batch 1: new library entries from Wikipedia (not cross-checked).

Usage: python batches/b01_new_entries.py <cache_dir>

Each entry below gives the editorial text (summary, significance — written for WARFRONT). The rest is read from
the Wikipedia article: manufacturer, year and milestone (service entry or first flight / commissioning) and the
infobox photo (a Commons file, self-hosted later by `npm run data:images`). Specs, variants, history, operators,
descriptions and alt text are then added by wiki_fill / wiki_history / wiki_operators / wiki_lead.
Existing files are never overwritten.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from wiki_fill import DATA, clean, find_template, params  # noqa: E402
from wiki_history import norm_date, start_dates, year_range  # noqa: E402
from wiki_operators import fetch  # noqa: E402

READ = "2 Dec 2026"

# slug, domain, category, wikipedia title, country text, origin ISO3s, summary, significance
NEW = [
    # ── air ──
    ("f-15-eagle", "air", "Fighter", "McDonnell Douglas F-15 Eagle", "United States", ["USA"],
     "A twin-engine, all-weather air-superiority fighter designed for the US Air Force.",
     "Shaped by lessons from air combat over Vietnam, the F-15 combined a powerful radar with high thrust and agility; later versions such as the F-15E and F-15EX added long-range strike roles."),
    ("a-10-thunderbolt-ii", "air", "Attack", "Fairchild Republic A-10 Thunderbolt II", "United States", ["USA"],
     "A twin-engine, straight-wing aircraft built for close air support of ground forces.",
     "The A-10 was designed around a large 30 mm rotary cannon and protection for its pilot and systems, and it has stayed in service through several planned retirements."),
    ("boeing-p-8-poseidon", "air", "Surveillance", "Boeing P-8 Poseidon", "United States", ["USA"],
     "A maritime patrol and anti-submarine aircraft derived from the Boeing 737 airliner.",
     "The P-8 replaced the turboprop P-3 Orion in US Navy service and has been bought by several allies, showing the shift to adapted commercial airframes for patrol work."),
    ("bell-boeing-v-22-osprey", "air", "Transport", "Bell Boeing V-22 Osprey", "United States", ["USA"],
     "A tiltrotor aircraft that takes off and lands like a helicopter and cruises like a turboprop aeroplane.",
     "The V-22 was the first tiltrotor to enter large-scale military service; accidents during its long development led to design and training changes."),
    ("lockheed-p-3-orion", "air", "Surveillance", "Lockheed P-3 Orion", "United States", ["USA"],
     "A four-engine turboprop maritime patrol aircraft developed from the Lockheed Electra airliner.",
     "The P-3 was the backbone of Western anti-submarine patrol during the Cold War and has been operated by many navies and air forces."),
    ("dassault-mirage-2000", "air", "Fighter", "Dassault Mirage 2000", "France", ["FRA"],
     "A single-engine French delta-wing multirole fighter.",
     "Fly-by-wire controls let the tailless delta stay agile at low speed; the Mirage 2000 was widely exported and was France's main fighter before the Rafale."),
    ("panavia-tornado", "air", "Attack", "Panavia Tornado", "Multinational (Europe)", ["GBR", "DEU", "ITA"],
     "A twin-engine, swing-wing combat aircraft developed jointly by the UK, West Germany and Italy.",
     "The Tornado was one of the first large European collaborative combat-aircraft programmes, a model later followed by the Eurofighter Typhoon."),
    ("sukhoi-su-35", "air", "Fighter", "Sukhoi Su-35", "Russia", ["RUS"],
     "A Russian twin-engine air-superiority fighter developed from the Su-27.",
     "The Su-35 adds thrust-vectoring engines and updated avionics to the Su-27 airframe and bridges the Flanker family and the Su-57."),
    ("mikoyan-mig-29", "air", "Fighter", "Mikoyan MiG-29", "Soviet Union", ["RUS"],
     "A Soviet twin-engine fighter designed for air superiority over the battlefield.",
     "Built in large numbers and exported to dozens of countries, the MiG-29 became one of the most widely used fighters of the late Cold War and after."),
    ("shenyang-j-16", "air", "Fighter", "Shenyang J-16", "China", ["CHN"],
     "A Chinese two-seat multirole strike fighter based on the Su-30 layout.",
     "The J-16 reflects China's development of the Flanker design with domestic radar, weapons and engines."),
    ("mil-mi-24", "air", "Helicopter", "Mil Mi-24", "Soviet Union", ["RUS"],
     "A large Soviet attack helicopter that can also carry a small number of troops.",
     "Often called a 'flying tank', the Mi-24 combined gunship and transport roles and was used heavily in the Soviet–Afghan War and many later conflicts."),
    ("kamov-ka-52", "air", "Helicopter", "Kamov Ka-52 Alligator", "Russia", ["RUS"],
     "A two-seat Russian attack helicopter with coaxial rotors.",
     "The Ka-52 is a side-by-side two-seat development of the single-seat Ka-50 and uses Kamov's contra-rotating rotors in place of a tail rotor."),
    ("eurocopter-tiger", "air", "Helicopter", "Eurocopter Tiger", "Multinational (Europe)", ["FRA", "DEU"],
     "A Franco-German attack helicopter, also operated by Spain and Australia.",
     "Conceived during the Cold War as an anti-tank helicopter, the Tiger entered service after it ended and was adapted for escort and fire-support roles."),
    ("agustawestland-aw101", "air", "Helicopter", "AgustaWestland AW101", "Multinational (Europe)", ["GBR", "ITA"],
     "A three-engine medium-lift helicopter developed by British and Italian industry.",
     "Known in British service as the Merlin, the AW101 is used for anti-submarine warfare, troop transport and search and rescue."),
    ("ilyushin-il-76", "air", "Transport", "Ilyushin Il-76", "Soviet Union", ["RUS"],
     "A four-engine strategic airlifter designed to operate from short and unprepared airstrips.",
     "The Il-76 has been the main heavy transport of the Soviet and Russian air forces and is also used as the basis of tanker and airborne-warning aircraft."),
    ("antonov-an-124", "air", "Transport", "Antonov An-124 Ruslan", "Soviet Union", ["UKR"],
     "A very large four-engine strategic airlifter designed by the Antonov bureau in Kyiv.",
     "For decades the An-124 was the largest military transport in series production, and civilian operators use it for outsize cargo."),
    ("tai-anka", "air", "Unmanned", "TAI Anka", "Türkiye", ["TUR"],
     "A Turkish medium-altitude, long-endurance unmanned aircraft.",
     "Anka was one of the first large unmanned aircraft developed by the Turkish aerospace industry and led to further armed and jet-powered designs."),
    # ── land ──
    ("leopard-1", "land", "Main battle tank", "Leopard 1", "West Germany", ["DEU"],
     "The first main battle tank developed in West Germany after the Second World War.",
     "The Leopard 1 favoured mobility and firepower over heavy armour and was adopted by many NATO and other armies before the Leopard 2 followed."),
    ("t-80", "land", "Main battle tank", "T-80", "Soviet Union", ["RUS"],
     "A Soviet main battle tank notable for its gas-turbine engine.",
     "The T-80 was among the first production tanks powered mainly by a gas turbine, giving high speed at the cost of fuel consumption."),
    ("bmp-2", "land", "Infantry fighting vehicle", "BMP-2", "Soviet Union", ["RUS"],
     "A Soviet amphibious infantry fighting vehicle armed with a 30 mm automatic cannon.",
     "The BMP-2 replaced the BMP-1's low-pressure gun with an automatic cannon better suited to engaging infantry and helicopters, and it was widely exported."),
    ("btr-80", "land", "Armoured personnel carrier", "BTR-80", "Soviet Union", ["RUS"],
     "An eight-wheeled Soviet amphibious armoured personnel carrier.",
     "The BTR-80 continued the BTR family of wheeled carriers and remains in service with many armies."),
    ("m109", "land", "Artillery", "M109 howitzer", "United States", ["USA"],
     "An American tracked self-propelled 155 mm howitzer.",
     "Repeatedly upgraded since the 1960s, the M109 became the most widely used self-propelled howitzer in the West."),
    ("pzh-2000", "land", "Artillery", "Panzerhaubitze 2000", "Germany", ["DEU"],
     "A German tracked self-propelled 155 mm howitzer with a highly automated loading system.",
     "The PzH 2000 is known for its high rate of fire and automation and has been adopted by several European armies."),
    ("caesar-howitzer", "land", "Artillery", "CAESAR self-propelled howitzer", "France", ["FRA"],
     "A French 155 mm howitzer mounted on a wheeled truck chassis.",
     "CAESAR reflects the trend towards lighter, truck-mounted artillery that can move quickly between firing positions."),
    ("m142-himars", "land", "Artillery", "M142 HIMARS", "United States", ["USA"],
     "An American wheeled rocket-artillery launcher carried on a medium tactical truck.",
     "HIMARS carries half the load of the tracked M270 on a lighter, air-transportable wheeled vehicle."),
    ("puma-ifv", "land", "Infantry fighting vehicle", "Puma (IFV)", "Germany", ["DEU"],
     "A German tracked infantry fighting vehicle with modular armour and an unmanned turret.",
     "The Puma replaced the Marder in German service; its development illustrates the cost and complexity of modern armoured vehicles."),
    ("warrior-ifv", "land", "Infantry fighting vehicle", "Warrior tracked armoured vehicle", "United Kingdom", ["GBR"],
     "A British tracked infantry fighting vehicle in service since the late 1980s.",
     "Warrior carried British infantry in the Gulf War, the Balkans, Iraq and Afghanistan."),
    ("namer", "land", "Infantry fighting vehicle", "Namer", "Israel", ["ISR"],
     "A heavily protected Israeli infantry fighting vehicle built on a Merkava tank chassis.",
     "Namer reflects an Israeli design choice to give infantry carriers protection close to that of a main battle tank."),
    ("type-15-tank", "land", "Main battle tank", "Type 15 tank", "China", ["CHN"],
     "A Chinese light tank designed for high-altitude and rough terrain.",
     "The Type 15 is lighter than a main battle tank so that it can operate in mountainous regions and be moved more easily."),
    ("k21", "land", "Infantry fighting vehicle", "K21", "South Korea", ["KOR"],
     "A South Korean tracked infantry fighting vehicle with amphibious capability.",
     "The K21 uses composite materials to save weight and replaced older carriers in the South Korean army."),
    ("c1-ariete", "land", "Main battle tank", "C1 Ariete", "Italy", ["ITA"],
     "The main battle tank of the Italian Army.",
     "Ariete was developed by an Italian industrial consortium and has been the Italian Army's principal tank since the 1990s."),
    ("vbci", "land", "Infantry fighting vehicle", "VBCI", "France", ["FRA"],
     "A French eight-wheeled infantry fighting vehicle.",
     "The VBCI replaced tracked AMX-10P vehicles in French service, reflecting a broader move to wheeled armour."),
    ("rooikat", "land", "Armoured car", "Rooikat", "South Africa", ["ZAF"],
     "A South African eight-wheeled armoured reconnaissance vehicle.",
     "Rooikat was shaped by South African experience with long-range mobile operations across open terrain."),
    ("mowag-piranha", "land", "Armoured personnel carrier", "MOWAG Piranha", "Switzerland", ["CHE"],
     "A Swiss family of wheeled armoured vehicles built in many versions and under licence abroad.",
     "Piranha designs were the basis of several other vehicles, including the Canadian LAV and the US Stryker."),
    # ── naval ──
    ("charles-de-gaulle", "naval", "Aircraft carrier", "French aircraft carrier Charles de Gaulle", "France", ["FRA"],
     "France's nuclear-powered aircraft carrier and the flagship of the French Navy.",
     "Charles de Gaulle is the only nuclear-powered carrier built outside the United States and operates catapult-launched Rafale M fighters."),
    ("kirov-class", "naval", "Cruiser", "Kirov-class battlecruiser", "Soviet Union", ["RUS"],
     "A class of large Soviet nuclear-powered guided-missile cruisers.",
     "The Kirov class were the largest surface combatants other than aircraft carriers built since the Second World War."),
    ("ticonderoga-class", "naval", "Cruiser", "Ticonderoga-class cruiser", "United States", ["USA"],
     "A class of US Navy guided-missile cruisers, the first ships built with the Aegis combat system.",
     "Ticonderoga cruisers provided air defence for carrier groups for decades and are being retired as newer ships take over."),
    ("zumwalt-class", "naval", "Destroyer", "Zumwalt-class destroyer", "United States", ["USA"],
     "A class of three large US Navy destroyers with an angular, low-signature hull.",
     "The Zumwalt programme was cut from a planned 32 ships to three as costs rose, and the ships are being given a new role."),
    ("type-052d-destroyer", "naval", "Destroyer", "Type 052D destroyer", "China", ["CHN"],
     "A class of Chinese guided-missile destroyers with phased-array radar and vertical launch cells.",
     "Built in large numbers, the Type 052D became a mainstay of the Chinese navy's modern surface fleet."),
    ("ohio-class", "naval", "Submarine", "Ohio-class submarine", "United States", ["USA"],
     "A class of large US nuclear-powered submarines, some carrying ballistic missiles and some converted to carry cruise missiles.",
     "The Ohio class has formed the sea-based leg of the US strategic deterrent since the early 1980s."),
    ("akula-class", "naval", "Submarine", "Akula-class submarine", "Soviet Union", ["RUS"],
     "A class of Soviet and Russian nuclear-powered attack submarines.",
     "The Akula class was noted in the West for being quieter than earlier Soviet submarines."),
    ("soryu-class", "naval", "Submarine", "Sōryū-class submarine", "Japan", ["JPN"],
     "A class of Japanese diesel-electric attack submarines.",
     "Later Sōryū boats were among the first operational submarines to use lithium-ion batteries."),
    ("collins-class", "naval", "Submarine", "Collins-class submarine", "Australia", ["AUS"],
     "A class of six Australian diesel-electric submarines built in Adelaide.",
     "The Collins class gave Australia a domestically built long-range submarine force; early problems were later largely resolved."),
    ("horizon-class", "naval", "Frigate", "Horizon-class frigate", "France / Italy", ["FRA", "ITA"],
     "A class of French and Italian air-defence frigates.",
     "Horizon began as a three-nation project with the UK, which left to build the Type 45 destroyer."),
    ("alvaro-de-bazan-class", "naval", "Frigate", "Álvaro de Bazán-class frigate", "Spain", ["ESP"],
     "A class of Spanish air-defence frigates fitted with the Aegis combat system.",
     "The class was one of the first European designs built around the US Aegis system, and its design was adapted for Australia's Hobart class."),
    ("sachsen-class", "naval", "Frigate", "Sachsen-class frigate", "Germany", ["DEU"],
     "A class of three German air-defence frigates.",
     "The Sachsen class carry the active phased-array APAR radar also used on Dutch frigates."),
    ("de-zeven-provincien-class", "naval", "Frigate", "De Zeven Provinciën-class frigate", "Netherlands", ["NLD"],
     "A class of four Dutch air-defence and command frigates.",
     "The class shares its APAR and SMART-L radars with the German Sachsen class."),
    ("shivalik-class", "naval", "Frigate", "Shivalik-class frigate", "India", ["IND"],
     "A class of Indian multirole stealth frigates.",
     "Shivalik was the first class of stealth frigates designed and built in India."),
    ("mogami-class", "naval", "Frigate", "Mogami-class frigate", "Japan", ["JPN"],
     "A class of compact Japanese multirole frigates with a small crew.",
     "The Mogami class uses a high degree of automation so that a smaller crew can operate the ship."),
    ("visby-class", "naval", "Corvette", "Visby-class corvette", "Sweden", ["SWE"],
     "A class of Swedish corvettes built largely from carbon-fibre composites.",
     "Visby was one of the first warship designs to be shaped throughout for low radar signature."),
    # ── systems ──
    ("mim-104-patriot", "systems", "Missile defence", "MIM-104 Patriot", "United States", ["USA"],
     "An American long-range surface-to-air missile system used against aircraft and ballistic missiles.",
     "Patriot became widely known during the 1991 Gulf War and has since been adopted by many countries."),
    ("s-400", "systems", "Missile defence", "S-400 missile system", "Russia", ["RUS"],
     "A Russian long-range surface-to-air missile system.",
     "The S-400 is a development of the S-300 family and has been exported to several countries."),
    ("thaad", "systems", "Missile defence", "Terminal High Altitude Area Defense", "United States", ["USA"],
     "An American system designed to intercept ballistic missiles in their final phase of flight.",
     "THAAD destroys targets by direct impact rather than with an explosive warhead, an approach known as hit-to-kill."),
    ("beidou", "systems", "Satellites", "BeiDou", "China", ["CHN"],
     "China's global satellite navigation system.",
     "BeiDou reached global coverage in 2020, joining GPS, GLONASS and Galileo as a worldwide navigation system."),
    ("navic", "systems", "Satellites", "Indian Regional Navigation Satellite System", "India", ["IND"],
     "India's regional satellite navigation system, also called NavIC.",
     "NavIC covers India and the surrounding region, giving India navigation signals under its own control."),
]


def infobox(t):
    for names in (["Infobox aircraft", "Infobox aircraft type", "Infobox aircraft begin"], ["Infobox weapon"],
                  ["Infobox ship class overview", "Infobox ship/class overview"],
                  ["Infobox ship career", "Infobox ship/career"], ["Infobox ship/image", "Infobox ship image"],
                  ["Infobox spaceflight"], ["Infobox navigation system"], ["Infobox"]):
        b = find_template(t, names)
        if b:
            yield params(b)


def first(v):
    v = clean(v or "")
    return v.split("; ")[0].strip(" …") if v else ""


def main(cache: Path):
    made = 0
    for slug, domain, cat, title, country, origin, summary, sig in NEW:
        path = DATA / domain / f"{slug}.json"
        if path.exists():
            continue
        doc = fetch(title, cache / f"{slug}.json")
        t = doc.get("parse", {}).get("wikitext", "")
        if not t:
            print("NO PAGE", slug, title); continue
        p = {}
        for d in infobox(t):
            for k, v in d.items():
                if v and k not in p:
                    p[k] = v
        manufacturer = first(p.get("manufacturer") or p.get("builders") or p.get("builder") or p.get("designer")
                             or p.get("developer") or p.get("operator"))
        milestone, year = None, None
        for key, label in [("introduction", "Entered service"), ("introduced", "Entered service"),
                           ("service", "Entered service"), ("in service", "Entered service"),
                           ("in commission", "Entered service"), ("commissioned", "Commissioned"),
                           ("first flight", "First flight"), ("launched", "Launched"),
                           ("production date", "Production from"), ("built range", "Built")]:
            raw = clean(start_dates(p.get(key, "")))
            d = norm_date(raw)
            if d:
                y = re.search(r"\d{4}", d).group(0)
                if key in ("service", "in service", "in commission", "production date", "built range"):
                    d = year_range(raw)[0] or y
                milestone, year = f"{label} {d}", int(y)
                break
        img = re.sub(r"^(File|Image):", "", clean(p.get("image") or "").strip(), flags=re.I) or None
        if img and "|" in img:
            img = img.split("|")[0]
        e = {"slug": slug, "name": re.sub(r"^(French aircraft carrier) ", "", title.replace("Terminal High Altitude Area Defense", "THAAD")),
             "domain": domain, "category": cat, "country": country, "manufacturer": manufacturer or "—",
             "year": year or 0, "milestone": milestone or "—", "image": slug, "summary": summary,
             "significance": sig, "specs": [],
             "sources": [{"label": f"Wikipedia — {title}", "url": "https://en.wikipedia.org/wiki/" + title.replace(" ", "_"),
                          "read": READ, "kind": "wikipedia"}],
             "origin": origin}
        if img:
            e["imageCommons"] = img.replace(" ", "_")
        path.write_text(json.dumps(e, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        made += 1
        print(f"{slug:30} {e['milestone']:28} {manufacturer[:30]:30} {img}")
    print("created", made)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
