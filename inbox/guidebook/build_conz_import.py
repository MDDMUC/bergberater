# -*- coding: utf-8 -*-
"""Copy best Conz New Age guidebook photos and emit web/dolomites-conz.js."""
from __future__ import annotations

import json
import shutil
from pathlib import Path

ROOT = Path(r"C:\Users\heyma\bergberater")
JPG = ROOT / "inbox" / "guidebook" / "conz-new-age-jpg"
OUT_IMG = ROOT / "web" / "assets" / "topos" / "dolomites" / "guidebook" / "conz-new-age"
OUT_JS = ROOT / "web" / "dolomites-conz.js"
INV = ROOT / "inbox" / "guidebook" / "CONZ-INVENTORY.md"

IMG_PREFIX = "assets/topos/dolomites/guidebook/conz-new-age"


def over_flags(grade_fr: str, pitches: int):
    """Map French free/obl to our UIAA-6 / 10-pitch locks."""
    g = grade_fr.lower().replace(" ", "")
    over_grade = False
    # crude parse
    free = g.split("(")[0]
    obl = ""
    if "obl" in g or "obb" in g:
        import re

        m = re.search(r"\((?:obl\.?|obb\.?)\s*([^)]+)\)", grade_fr, re.I)
        if m:
            obl = m.group(1).strip().lower()

    def harder_than_6a(s: str) -> bool:
        s = s.replace(" ", "")
        if not s:
            return False
        order = ["4a", "4b", "4c", "5a", "5b", "5c", "6a", "6a+", "6b", "6b+", "6c", "6c+", "7a", "7a+", "7b"]
        # normalize unicode plus
        s = s.replace("＋", "+")
        for i, x in enumerate(order):
            if s.startswith(x):
                return i > order.index("6a")
        if "7" in s:
            return True
        if "6c" in s or "6b" in s:
            return True
        if "6a+" in s:
            return False  # at cap
        return False

    if harder_than_6a(free):
        if obl and not harder_than_6a(obl.replace("obl.", "").strip()):
            over_grade = "partial"
        else:
            over_grade = True
    over_pitch = pitches > 10
    return over_grade, over_pitch


# Each route: slug, name, wall, massif, aspect, grade_fr, m, pitches, protection note,
# approach short, descent short, fa, page, text_jpg, topo_jpg, wall_jpg, notes, existing_id?
ROUTES = [
    # --- Brenta / Corna Rossa ---
    dict(slug="un-altro-giro-di-giostra", name="Un altro giro di giostra", wall="Corna Rossa", massif="Brenta", aspect="W", grade="5c (5a obl.)", m=250, pitches=7, prot="S1", approach="Madonna di Campiglio / Graffer hut approaches to Corna Rossa W", descent="Rappel the route / hut paths", fa="Damioli / Tocchini 2007", page=18, text="20260906_153357.jpg", topo="20260906_153408.jpg", wallp="20260906_153341.jpg", gear="11 draws"),
    dict(slug="quinto-e-lina", name="Quinto e Lina", wall="Corna Rossa", massif="Brenta", aspect="W", grade="6a+ (6a obl.)", m=220, pitches=7, prot="S1", approach="Corna Rossa W from Graffer", descent="Rappel", fa="Malfatti / Oprandi 1998", page=None, text="20260906_153447.jpg", topo="20260906_153453.jpg", wallp="20260906_153341.jpg", gear="14 draws", notes="Black streak often wet after rain"),
    dict(slug="zordano", name="Zordano", wall="Corna Rossa", massif="Brenta", aspect="SW", grade="6c", m=240, pitches=8, prot="S2", approach="Corna Rossa SW", descent="Rappel", fa="Vidi / Beltrami 2004", page=None, text="20260906_153504.jpg", topo="20260906_153509.jpg", wallp="20260906_153341.jpg", gear="15 draws"),
    dict(slug="via-dell-arma", name="Via dell'Arma", wall="Corna Rossa / Torrione SAT", massif="Brenta", aspect="SE", grade="6b (6a obl.)", m=205, pitches=8, prot="S1", approach="Corna Rossa SE to Torrione SAT", descent="Rappel / walk bands", fa="Vidi et al. 1991", page=None, text="20260906_153518.jpg", topo="20260906_153521.jpg", wallp="20260906_153341.jpg", gear="12 draws"),
    dict(slug="pisolo", name="Pisolo", wall="Corna Rossa short tower", massif="Brenta", aspect="S", grade="6a", m=80, pitches=4, prot="S2", approach="Shared short-tower sector", descent="Rappel / scramble N flank", fa="", page=None, text="20260906_153529.jpg", topo="20260906_153533.jpg", wallp="20260906_153341.jpg", gear="12 draws"),
    dict(slug="gongolo", name="Gongolo", wall="Corna Rossa short tower", massif="Brenta", aspect="SE", grade="6c (6a+ obl.)", m=80, pitches=4, prot="S2", approach="Shared short-tower sector", descent="Rappel", fa="", page=None, text="20260906_153529.jpg", topo="20260906_153533.jpg", wallp="20260906_153341.jpg", gear="12 draws"),
    dict(slug="architetto-10", name="Architetto-10", wall="Corna Rossa short tower", massif="Brenta", aspect="E", grade="6a", m=80, pitches=4, prot="S2", approach="Shared short-tower sector", descent="Rappel / scramble", fa="S. & F. Vidi 2004", page=None, text="20260906_153529.jpg", topo="20260906_153533.jpg", wallp="20260906_153341.jpg", gear="12 draws"),
    dict(slug="via-stefano-vidi", name="Via Stefano Vidi", wall="Corna Rossa", massif="Brenta", aspect="SW", grade="6b (6a obl.)", m=165, pitches=6, prot="S2", approach="Graffer to SW sector", descent="Rappel", fa="F. & V. Vidi / Viviani 2015", page=None, text="20260906_153545.jpg", topo="20260906_153548.jpg", wallp="20260906_153341.jpg", gear="draws"),
    dict(slug="un-indovino-mi-disse", name="Un indovino mi disse", wall="Corna Rossa", massif="Brenta", aspect="SW", grade="5c (5b obl.)", m=150, pitches=6, prot="S1", approach="Graffer SW sector", descent="Rappel", fa="", page=None, text="20260906_153545.jpg", topo="20260906_153548.jpg", wallp="20260906_153341.jpg", gear="draws", notes="Linked on topo with La punta nella roccia"),
    dict(slug="soloist", name="Soloist", wall="Corna Rossa", massif="Brenta", aspect="SW", grade="5c (5a obl.)", m=95, pitches=4, prot="S1", approach="Graffer SW sector", descent="Rappel", fa="", page=None, text="20260906_153545.jpg", topo="20260906_153548.jpg", wallp="20260906_153341.jpg", gear="draws"),
    dict(slug="aurora", name="Aurora", wall="Torrione di Vallesinella", massif="Brenta", aspect="SW", grade="7a (6b obl.)", m=210, pitches=6, prot="S2", approach="Vallesinella / Tuckett approaches", descent="Rappel", fa="", page=None, text="20260906_153555.jpg", topo="20260906_153558.jpg", wallp="", gear="12 draws"),
    dict(slug="ciliegia", name="Ciliegia", wall="Castello di Vallesinella", massif="Brenta", aspect="N", grade="5a", m=120, pitches=5, prot="S2", approach="Tuckett / Vallesinella", descent="Rappel 60 m", fa="", page=None, text="20260906_153606.jpg", topo="20260906_153610.jpg", wallp="", gear="10 draws + friends"),
    dict(slug="via-dell-ingegnere", name="Via dell'Ingegnere", wall="Castelletto inferiore di Vallesinella", massif="Brenta", aspect="S", grade="6a+ (6a obl.)", m=200, pitches=6, prot="S1", approach="Vallesinella S faces", descent="Rappel", fa="", page=None, text="20260906_153622.jpg", topo="20260906_153633.jpg", wallp="", gear="10 draws"),
    dict(slug="kirkaemasun", name="Kirkaemasun", wall="Castelletto inferiore di Vallesinella", massif="Brenta", aspect="S", grade="6c (6b obl.)", m=225, pitches=7, prot="S2", approach="Vallesinella S faces", descent="Rappel", fa="P. Vidi / F. Mase 2000", page=None, text="20260906_153622.jpg", topo="20260906_153633.jpg", wallp="", gear="10 draws"),
    dict(slug="raponzolo", name="Raponzolo", wall="Castelletto inferiore di Vallesinella", massif="Brenta", aspect="S", grade="5c", m=220, pitches=7, prot="SR2", approach="Vallesinella road then trail", descent="Rappel / walk", fa="Maffei / Vidi 1986 (bolted 2001)", page=None, text="20260906_153640.jpg", topo="20260906_153648.jpg", wallp="", gear="8 draws + nuts/friends"),
    dict(slug="primi-passi-da-primo", name="Primi passi da Primo", wall="Castelletto inferiore di Mezzo", massif="Brenta", aspect="S", grade="4b", m=200, pitches=7, prot="SR2", approach="Vallesinella", descent="Walk / rappel", fa="P. & S. Vidi et al. 2008", page=None, text="20260906_153656.jpg", topo="20260906_153703.jpg", wallp="", gear="8 draws + friends, 60 m"),
    dict(slug="un-sorriso-per-tutti", name="Un sorriso per tutti", wall="Castelletto inferiore di Mezzo", massif="Brenta", aspect="S", grade="6b (6a obl.)", m=180, pitches=6, prot="S2", approach="Vallesinella", descent="Rappel", fa="", page=None, text="20260906_153656.jpg", topo="20260906_153703.jpg", wallp="", gear="draws"),
    dict(slug="in-safta-ft-ci", name="In safta ft ci", wall="Spallone Irene", massif="Brenta", aspect="SW", grade="6c (6b obl.)", m=120, pitches=6, prot="S2", approach="Spallone Irene", descent="Rappel", fa="Vidi / Burrini 1993", page=None, text="20260906_153712.jpg", topo="20260906_153716.jpg", wallp="", gear="10 draws, 60 m"),
    dict(slug="le-soleil-te-regarde", name="Le soleil te regardé", wall="Punte di Campiglio", massif="Brenta", aspect="S", grade="6c+ A0 (6b obl.)", m=235, pitches=6, prot="SR2", approach="From hut toward Punte di Campiglio", descent="Rappel", fa="", page=None, text="20260906_153722.jpg", topo="20260906_153726.jpg", wallp="", gear="draws"),
    dict(slug="hakuna-matata", name="Hakuna Matata", wall="Punte di Campiglio", massif="Brenta", aspect="S", grade="6b (6a+ obl.)", m=250, pitches=8, prot="SR2", approach="Punte di Campiglio", descent="Rappel", fa="", page=None, text="20260906_153732.jpg", topo="", wallp="20260906_153735.jpg", gear="10 draws + small gear", notes="Wall photo present; drawn topo not in this photo set"),
    dict(slug="trilly-black-white", name="Trilly Black & White", wall="Croz del Rifugio", massif="Brenta", aspect="N", grade="6b", m=150, pitches=5, prot="S1", approach="Minutes from Rifugio Pedrotti", descent="Rappel", fa="Nicolini", page=None, text="20260906_153747.jpg", topo="", wallp="", gear="11 draws", notes="Topo plate not in this photo set — text only"),
    dict(slug="lady-castelli", name="Lady Castelli", wall="Croz del Rifugio", massif="Brenta", aspect="N", grade="6c+ (6b obl.)", m=130, pitches=4, prot="S2", approach="Pedrotti", descent="Rappel", fa="Nicolini / Galizzi 2012", page=None, text="20260906_153747.jpg", topo="", wallp="", gear="11 draws", notes="Topo plate not in this photo set — text only"),
    dict(slug="i-violinisti", name="I Violinisti", wall="Croz del Rifugio", massif="Brenta", aspect="N", grade="6a", m=115, pitches=4, prot="S2", approach="Pedrotti", descent="Rappel", fa="Nicolini / Galizzi 2012", page=None, text="20260906_153747.jpg", topo="", wallp="", gear="10 draws", notes="Topo plate not in this photo set — text only"),
    dict(slug="la-gioventu-dei-vecchi-eroi", name="La gioventù dei vecchi eroi", wall="Campanile Teresa", massif="Brenta", aspect="SW", grade="6a+", m=120, pitches=6, prot="S2", approach="Campanile Teresa", descent="Rappel", fa="", page=None, text="20260906_153754.jpg", topo="20260906_153758.jpg", wallp="", gear="10 draws"),
    dict(slug="la-ruga-della-madonnina", name="La ruga della Madonnina", wall="Brenta Alta", massif="Brenta", aspect="S", grade="6a", m=130, pitches=5, prot="S2", approach="Brenta Alta S", descent="Rappel / bands to normale", fa="", page=None, text="20260906_153805.jpg", topo="20260906_153807.jpg", wallp="", gear="10 draws"),
    dict(slug="in-rispetto-del-passato", name="In rispetto del passato", wall="Brenta Alta", massif="Brenta", aspect="S", grade="6c", m=100, pitches=3, prot="S2", approach="Brenta Alta S", descent="Rappel", fa="", page=None, text="20260906_153805.jpg", topo="20260906_153807.jpg", wallp="", gear="10 draws"),
    dict(slug="via-degli-amici-massodi", name="Via degli Amici", wall="Castel Alto dei Massodi", massif="Brenta", aspect="S", grade="6b (6a obl.)", m=250, pitches=8, prot="S2", approach="Brenta / Massodi approaches from hut network", descent="Rappel the route", fa="", page=None, text="20260906_153823.jpg", topo="20260906_153859.jpg", wallp="20260906_153853.jpg", gear="12 draws", notes="Not the Fanis Torre del Lago Via degli Amici"),
    # --- Brenta continued / Rosengarten / Marmolada / Sella ---
    dict(slug="riccardo", name="Riccardo", wall="Cima Fontanefredde", massif="Brenta", aspect="", grade="5c", m=395, pitches=11, prot="RS2", approach="Molveno Bahn → La Montanara → Croz dell'Altissimo → Selvata → toward Pedrotti; scree to wall", descent="Rappel the route", fa="Zanetti / Bonvecchio 2012", page=None, text="20260906_153812.jpg", topo="20260906_153815.jpg", wallp="", gear="10 draws + small/medium friends"),
    dict(slug="moondance", name="Moondance", wall="Cima Uomo", massif="Brenta", aspect="", grade="6c", m=299, pitches=6, prot="S2", approach="Tenno / Passo di Pra Castron under yellow S pillar (~1 h)", descent="Rappel 4×40 m (needs 80 m rope per book)", fa="Bellomi / Lucchini 2019", page=None, text="20260906_153833.jpg", topo="20260906_153836.jpg", wallp="", gear="14–16 draws, 80 m rope"),
    dict(slug="calende-greche", name="Calende Greche", wall="Cima Omet", massif="Brenta", aspect="W", grade="7b (6c obl.)", m=260, pitches=9, prot="S2", approach="Tenno road toward Tovel; Malga Tuena then steep grass (~1 h)", descent="Rappel the route", fa="Sighel / Baldessari / Dallapiccola / Bassi 2013", page=None, text="20260906_153844.jpg", topo="20260906_153846.jpg", wallp="", gear="draws + small/medium friends"),
    dict(slug="occhio-becco", name="Occhio Becco", wall="Zoccolo della Selvaggia", massif="Rosengarten", aspect="SW", grade="6a", m=165, pitches=7, prot="S1", approach="Gardeccia path 583 Scalette ~5–20 min then traverse to tower", descent="Rappel the route", fa="Borgonovo / Rasom 2011", page=None, text="20260906_153920.jpg", topo="20260906_153923.jpg", wallp="", gear="12 draws"),
    dict(slug="il-fuoco-fra-le-nuvole", name="Il fuoco fra le nuvole", wall="Gran Fermeda", massif="Rosengarten", aspect="S", grade="6a+ (5c obl.)", m=140, pitches=5, prot="S1", approach="Gardeccia Scalette 583 ~30 min to big crack line", descent="Rappel 60 m doubles preferred", fa="Fabio Giongo 2009", page=None, text="20260906_153952.jpg", topo="20260906_153955.jpg", wallp="", gear="12 draws"),
    dict(slug="della-fonte-della-giovinezza", name="Della fonte della giovinezza", wall="Pala della Ghiaccia", massif="Rosengarten", aspect="W", grade="6c+", m=270, pitches=8, prot="S2", approach="Gardeccia Scalette to ramp then right to W face (~)", descent="Rappel or normale + Scalette path", fa="Giongo / Bonet 2013", page=None, text="20260906_154007.jpg", topo="20260906_154010.jpg", wallp="", gear="13 draws + medium friends last pitch"),
    dict(slug="via-delle-guide-averau", name="Via delle Guide", wall="Torre Grande di Averau", massif="Averau / Cinque Torri area", aspect="W", grade="5+", m=190, pitches=7, prot="S1", approach="From Scoiattoli / Averau hut toward Torre Grande di Averau", descent="Rappel / walk per book", fa="", page=None, text="20260906_154019.jpg", topo="20260906_154026.jpg", wallp="", gear="12 draws", notes="Averau Torre Grande — not Cinque Torri Via delle Guide and not Torre del Lago"),
    dict(slug="via-aldo-gross", name="Via Aldo Gross", wall="Maerins", massif="Marmolada / Val San Nicolò", aspect="S", grade="6b", m=290, pitches=9, prot="S2", approach="Pozza di Fassa / Val San Nicolò parking then crag path to sector 2", descent="Comfortable path", fa="Bortoli / Mioni 1964 (rebolted 2018)", page=None, text="20260906_154051.jpg", topo="20260906_154057.jpg", wallp="", gear="10 draws", notes="Classic rebolted with bolts"),
    dict(slug="occhi-dacqua", name="Occhi d'acqua", wall="Torre del Formenton", massif="Marmolada", aspect="S", grade="7b (6c obl.)", m=210, pitches=8, prot="S3", approach="Passo San Pellegrino → Fuciade → Forca Rossa trail to tower", descent="Rappel", fa="Bozzetta / Carpella 2015", page=None, text="20260906_154107.jpg", topo="20260906_154112.jpg", wallp="", gear="10 draws"),
    dict(slug="via-del-caminetto", name="Via del Caminetto", wall="Erster Sellaturm / First Sella Tower", massif="Sella", aspect="S", grade="5c (5b obl.)", m=200, pitches=6, prot="S1", approach="Passo Sella parking · short approach to S face", descent="Rappel the route", fa="M. Bernardi, A. Bernardi, M. Giordani 1991", page=62, text="20260906_154142.jpg", topo="20260906_154149.jpg", wallp="20260906_154153.jpg", gear="12 draws"),
    dict(slug="via-tridentina-sella", name="Via Tridentina", wall="Erster Sellaturm / First Sella Tower", massif="Sella", aspect="S", grade="6a+ (5c obl.)", m=210, pitches=7, prot="S2", approach="Passo Sella · same S face as Caminetto", descent="Rappel the route", fa="M. Bernardi, A. Bernardi, M. Giordani 1991", page=64, text="20260906_154205.jpg", topo="20260906_154206.jpg", wallp="20260906_154215.jpg", gear="12 draws", notes="Not the Sass dla Crusc Tridentina"),
    # --- Fanis / Torre del Lago / Scotoni ---
    dict(slug="finche-ce-vita", name="Finché c'è vita c'è speranza", wall="Cima Scotoni", massif="Fanis / Capanna Alpina", aspect="", grade="6b+ (6a obl.)", m=280, pitches=10, prot="ottima", approach="Capanna Alpina → Scotoni trail; leave at stream, scree ~1 h", descent="W ledge to normale → Scotoni → Capanna Alpina", fa="Bernardi / Fanton 1991", page=None, text="20260906_154233.jpg", topo="20260906_154244.jpg", wallp="20260906_154253.jpg", gear="12 draws + medium friends"),
    dict(slug="via-degli-amici", name="Via degli Amici", wall="Torre del Lago", massif="Fanis", aspect="", grade="6b (6a obl.)", m=250, pitches=9, prot="ottima", approach="Capanna Alpina ~1h15 via Scotoni trail + scree", descent="Torre del Lago normale → Scotoni → Capanna Alpina", fa="Bernardi / Fanton 1992", page=91, text="20260906_154301.jpg", topo="20260906_154310.jpg", wallp="20260906_154319.jpg", gear="12 draws + medium friends"),
    dict(slug="via-della-luna", name="Via della Luna", wall="Torre del Lago", massif="Fanis", aspect="", grade="6a+ (6a obl.)", m=250, pitches=8, prot="ottima", approach="Capanna Alpina / Scotoni scree", descent="Normale", fa="Bernardi / Fanton 1992", page=93, text="20260906_154326.jpg", topo="20260906_154330.jpg", wallp="20260906_154343.jpg", gear="12 draws"),
    dict(slug="via-del-drago", name="Via del Drago", wall="Torre del Lago", massif="Fanis", aspect="", grade="6b (6a obl.)", m=280, pitches=10, prot="ottima", approach="Capanna Alpina / Scotoni", descent="Normale", fa="Bernardi / Fanton 1992", page=95, text="20260906_154350.jpg", topo="20260906_154358.jpg", wallp="20260906_154407.jpg", gear="12 draws"),
    dict(slug="via-dei-camosci", name="Via dei Camosci", wall="Torre del Lago", massif="Fanis", aspect="", grade="6a+ (6a obl.)", m=250, pitches=9, prot="ottima", approach="Capanna Alpina / Scotoni", descent="Normale", fa="Bernardi / Fanton 1992", page=97, text="20260906_154422.jpg", topo="20260906_154431.jpg", wallp="20260906_154444.jpg", gear="12 draws"),
    dict(slug="via-del-camino-fanis", name="Via del Camino", wall="Torre del Lago", massif="Fanis", aspect="", grade="6a (5c obl.)", m=220, pitches=8, prot="ottima", approach="Capanna Alpina; also ~30 min from Scotoni", descent="Normale", fa="Bernardi / Fanton 1993", page=99, text="20260906_154454.jpg", topo="20260906_154505.jpg", wallp="20260906_154515.jpg", gear="12 draws"),
    dict(slug="via-delle-guide-torre-lago", name="Via delle Guide", wall="Torre del Lago", massif="Fanis", aspect="", grade="6a+ (6a obl.)", m=250, pitches=9, prot="ottima", approach="Capanna Alpina / Scotoni", descent="Normale", fa="Bernardi / Fanton 1993", page=101, text="20260906_154525.jpg", topo="20260906_154535.jpg", wallp="", gear="12 draws", notes="Not Averau Via delle Guide"),
    # --- Falzarego / Settsass / Col dei Bos / Tofane / Cinque Torri ---
    dict(slug="sole-e-metallo", name="Sole e metallo", wall="Castello del Settsass", massif="Falzarego / Valparola", aspect="S", grade="6b (5c obl.)", m=200, pitches=6, prot="S2", approach="Valparola path 23 toward Pra Longia / Col di Lana ~45 min; red sling at start", descent="Off-trail until path back to Valparola hut", fa="Cannarella / Rosada 2002", page=168, text="20260906_154556.jpg", topo="20260906_154559.jpg", wallp="", gear="12 draws + slings for stands/threads", existing="dolo-sole-metallo", notes="Conz: mostly 8 mm inox + 10 mm stands; friends hard to place"),
    dict(slug="second-life", name="Second Life", wall="Castello del Settsass", massif="Falzarego / Valparola", aspect="S", grade="6a (5c obl.)", m=210, pitches=6, prot="S2", approach="Same Valparola path 23 ~45 min", descent="Toward Valparola hut path", fa="Lucchi / Russo 2018", page=168, text="20260906_154556.jpg", topo="20260906_154559.jpg", wallp="", gear="12 draws"),
    # Sass de Stria / Goldinger tunnel sector (Conz p.~172–178)
    dict(slug="berge-in-flamme", name="Berge in Flamme", wall="Sass de Stria / Goldinger", massif="Falzarego", aspect="", grade="5c", m=220, pitches=6, prot="SR2", approach="Pian di Falzarego / Caprile side toward Goldinger tunnel walls", descent="Rappel / walk per book", fa="", page=172, text="20260906_154613.jpg", topo="20260906_154606.jpg", wallp="20260906_154622.jpg", gear="10 draws + medium friends"),
    dict(slug="sturmtruppen", name="Sturmtruppen", wall="Sass de Stria / Goldinger", massif="Falzarego", aspect="", grade="5b", m=240, pitches=7, prot="SR2", approach="Same Goldinger / Sass de Stria approaches", descent="Rappel / walk", fa="", page=172, text="20260906_154613.jpg", topo="20260906_154606.jpg", wallp="20260906_154622.jpg", gear="10 draws + medium friends", notes="Classic character; some mobile gear needed around 4a–5b"),
    dict(slug="ultimatule", name="Ultimatule", wall="Sass de Stria / Goldinger", massif="Falzarego", aspect="E", grade="6c (6a obl.)", m=220, pitches=7, prot="S1", approach="Toward Goldinger tunnel slot; sport bolts visible", descent="Rappel", fa="R. Galvagni with D. Filippi", page=172, text="20260906_154613.jpg", topo="20260906_154606.jpg", wallp="20260906_154622.jpg", gear="11 draws + slings + medium friends"),
    dict(slug="ruben-gonzales", name="Ruben Gonzales", wall="Sass de Stria / Falzarego slabs", massif="Falzarego", aspect="", grade="6b+ (6a obl.)", m=270, pitches=8, prot="S2", approach="Pian di Falzarego toward Caprile; ~30 min to base near Compay Segundo", descent="Walk meadows to Falzarego", fa="", page=176, text="20260906_154627.jpg", topo="20260906_154644.jpg", wallp="", gear="11 draws + slings", notes="Slab sport; a bit harder than Compay Segundo"),
    dict(slug="compay-segundo", name="Compay Segundo", wall="Sass de Stria / Falzarego slabs", massif="Falzarego", aspect="", grade="6b (6a obl.)", m=200, pitches=7, prot="S2", approach="Pian di Falzarego toward Caprile to wall foot", descent="Walk to pass", fa="", page=178, text="20260906_154636.jpg", topo="20260906_154644.jpg", wallp="", gear="14 draws + slings"),
    dict(slug="corto-maltese", name="Corto Maltese", wall="Sass de Stria / Falzarego", massif="Falzarego", aspect="W", grade="6a (5c obl.)", m=260, pitches=7, prot="SR2", approach="Same Pian di Falzarego / Caprile approach", descent="Meadows to Falzarego", fa="R. Galvagni / F. Lindler", page=178, text="20260906_154636.jpg", topo="20260906_154644.jpg", wallp="", gear="14 draws + slings", notes="Bolted but first pitches need alpine judgment"),
    dict(slug="orizzonti-di-gloria", name="Orizzonti di Gloria", wall="Piccolo Lagazuoi / Martini ledge", massif="Falzarego", aspect="S", grade="6a", m=280, pitches=7, prot="SR2", approach="Lagazuoi Bahn parking; under cables to yellow shield ~30 min", descent="Right on Cengia Martini to Lagazuoi tunnel path", fa="", page=182, text="20260906_154650.jpg", topo="20260906_154653.jpg", wallp="20260906_154702.jpg", gear="draws + medium friends + slings if rappelling", existing="dolo-orizzonti"),
    dict(slug="fante-di-cuori", name="Fante di Cuori", wall="Piccolo Lagazuoi area", massif="Falzarego", aspect="", grade="6c+ (6b obl.)", m=240, pitches=8, prot="S2", approach="Lagazuoi Bahn parking sector", descent="Martini ledge / tunnel path", fa="", page=182, text="20260906_154650.jpg", topo="20260906_154653.jpg", wallp="20260906_154702.jpg", gear="draws + friends"),
    dict(slug="odio-la-guerra", name="Odio la Guerra", wall="Falzarego / Tofane sector", massif="Falzarego", aspect="", grade="6c (6b obl.)", m=200, pitches=6, prot="S2", approach="From Falzarego Pass up path then scree ~30 min; name plate at start", descent="Path back to parking", fa="M. Dibona", page=184, text="20260906_154659.jpg", topo="", wallp="", gear="12 draws, 60 m rope", notes="Topo plate not clearly paired in shoot — text present"),
    dict(slug="bella-e-monella", name="Bella e Monella", wall="Torri di Falzarego", massif="Falzarego", aspect="", grade="6a+", m=255, pitches=8, prot="S2", approach="Falzarego ~1 km toward Cortina to Restaurant Strobel then trail to towers ~30 min", descent="NW chimney (III, concrete pegs) then path", fa="", page=188, text="20260906_154713.jpg", topo="20260906_154720.jpg", wallp="", gear="12 draws", existing="dolo-bella-monella"),
    dict(slug="the-wall", name="The Wall", wall="Torri di Falzarego", massif="Falzarego", aspect="", grade="7a (6c obl.)", m=300, pitches=11, prot="S2", approach="Same Strobel / Falzarego towers approach", descent="NW chimney / path", fa="", page=188, text="20260906_154713.jpg", topo="20260906_154720.jpg", wallp="", gear="12 draws", existing="dolo-the-wall", notes="Over grade and over pitch"),
    dict(slug="gaudeamus", name="Gaudeamus", wall="Col dei Bos", massif="Falzarego", aspect="S", grade="5c (5b obl.)", m=450, pitches=11, prot="RS2", approach="Falzarego ~1 km toward Cortina to Restaurant Strobel then trail to towers", descent="Left over meadows to ferrata exit / parking", fa="M. Dibona 2009", page=192, text="20260906_154731.jpg", topo="20260906_154740.jpg", wallp="20260906_154748.jpg", gear="10 draws + slings + medium friends"),
    dict(slug="brigida", name="Brigida", wall="Triangolo del Col dei Bos", massif="Falzarego", aspect="W", grade="6a+ (5c obl.)", m=185, pitches=6, prot="S2", approach="Toward Forcella Col dei Bos tunnel then left up steep path ~45 min", descent="4×30 m rappels on route anchors", fa="Dibona / Nasce", page=196, text="20260906_154755.jpg", topo="20260906_154758.jpg", wallp="", gear="10 draws + slings + friends"),
    dict(slug="pachia", name="Pachia", wall="Castelletto delle Tofane", massif="Tofane", aspect="NW", grade="7a (6c obl.)", m=220, pitches=9, prot="S2", approach="From Castelletto access / Galleria area", descent="Rappel", fa="Sterni / Florit 2003", page=198, text="20260906_154803.jpg", topo="20260906_154808.jpg", wallp="", gear="12 draws + slings"),
    dict(slug="la-grande-guerra", name="La Grande Guerra", wall="Castelletto delle Tofane", massif="Tofane", aspect="NW", grade="6c (6b obl.)", m=220, pitches=8, prot="S2", approach="~50 m right of Pachia", descent="Rappel or to Galleria tunnel path", fa="Sterni / Sacchi / Florit 2003", page=198, text="20260906_154803.jpg", topo="20260906_154808.jpg", wallp="", gear="12 draws, 70 m rope"),
    dict(slug="gugu", name="Gugu", wall="Castelletto delle Tofane", massif="Tofane", aspect="SW", grade="6a+ (5c obl.)", m=240, pitches=8, prot="SR2", approach="Castelletto access", descent="Rappel", fa="Dibona / Alexander / Nasce", page=198, text="20260906_154803.jpg", topo="20260906_154811.jpg", wallp="20260906_154821.jpg", gear="friends helpful", notes="Also labeled Gugu (Francesco Leardi)"),
    dict(slug="spigolo-zero", name="Spigolo Zero", wall="Tofana di Rozes · Primo Pilastro", massif="Tofane", aspect="SE", grade="6a (5c obl.)", m=400, pitches=11, prot="S2", approach="Dibona hut path to base of first pillar ~40 min", descent="2×40 m chain rappels then walk", fa="Dibona / Nasce / Bacchin 2019", page=None, text="20260906_154834.jpg", topo="20260906_154845.jpg", wallp="20260906_154840.jpg", gear="10 draws + friends, 50 m ropes"),
    dict(slug="parole-e-pensieri", name="Parole e pensieri", wall="Tofana di Rozes area", massif="Tofane", aspect="SW", grade="6b+ (6a+ obl.)", m=250, pitches=7, prot="S2", approach="Ra Valles / Freccia nel Cielo then Forcella Rossa ~40 min", descent="Left into gully / exit", fa="M. Dibona 2019", page=208, text="20260906_154851.jpg", topo="20260906_154855.jpg", wallp="", gear="14 draws + small friends/nuts"),
    dict(slug="finlandia", name="Finlandia", wall="Cinque Torri · Torre Grande Nord", massif="Cinque Torri", aspect="E", grade="6b (6a obl.)", m=125, pitches=5, prot="S1", approach="5 Torri or Scoiattoli hut ~15 min under E wall", descent="N rappel from summit", fa="Gstrein / Jokinen 1959 (later bolted)", page=210, text="20260906_154903.jpg", topo="20260906_154908.jpg", wallp="", gear="14 draws + slings + friends"),
    dict(slug="dibona-nasce", name="Dibona–Nasce", wall="Cinque Torri · Torre Grande", massif="Cinque Torri", aspect="N", grade="5b", m=130, pitches=5, prot="S2", approach="N side Torre Grande near col; yellow corner, inox at 5 m", descent="N rappel from summit (chain)", fa="Dibona / Nasce", page=214, text="20260906_154918.jpg", topo="", wallp="", gear="10 draws + slings + friends", notes="Text page only in this shoot — topo/wall frames not photographed before Sass dla Crusc section"),
    # --- Sass dla Crusc ---
    dict(slug="el-mezdi", name="El Mezdi", wall="Sass dla Crusc / Heiligkreuzkofel", massif="Fanes / Val Badia", aspect="W", grade="6a", m=250, pitches=8, prot="ottima", approach="Santa Croce sanctuary → forcella; scree canal then left ledge ~45–50 min", descent="Rappel the route", fa="Manolo 1982", page=268, text="20260906_154922.jpg", topo="20260906_154932.jpg", wallp="20260906_154940.jpg", gear="12 draws + friend"),
    dict(slug="la-crusc", name="La Crusc", wall="Sass dla Crusc / Heiligkreuzkofel", massif="Fanes / Val Badia", aspect="W", grade="6a", m=280, pitches=9, prot="ottima", approach="Santa Croce / Heiligkreuz ~1 h", descent="Rappel the route", fa="Grill / F. & T. Riegler 2012", page=270, text="20260906_154951.jpg", topo="20260906_155017.jpg", wallp="20260906_155010.jpg", gear="14 draws + friends 0.3–3"),
    dict(slug="tridentina-crusc", name="Tridentina", wall="Sass dla Crusc / Heiligkreuzkofel", massif="Fanes / Val Badia", aspect="W", grade="6a+", m=250, pitches=8, prot="ottima", approach="Santa Croce forcella + scree", descent="Rappel or Ju dla Crusc / normale", fa="Rabanser / Corona 1997", page=272, text="20260906_155024.jpg", topo="20260906_155035.jpg", wallp="20260906_155046.jpg", gear="12 draws + friends 0.4–2"),
    dict(slug="via-della-madonna", name="Via della Madonna", wall="Sass dla Crusc / Heiligkreuzkofel", massif="Fanes / Val Badia", aspect="W", grade="6a", m=250, pitches=8, prot="ottima", approach="Santa Croce", descent="Rappel", fa="Mariacher / Schiestl 1980", page=274, text="20260906_155058.jpg", topo="20260906_155108.jpg", wallp="20260906_155125.jpg", gear="draws"),
    dict(slug="ieri-oggi-domani", name="Ieri, Oggi, Domani", wall="Sass dla Crusc / Heiligkreuzkofel", massif="Fanes / Val Badia", aspect="W", grade="6a", m=280, pitches=10, prot="ottima", approach="Santa Croce", descent="Rappel", fa="Grill / F. & T. Riegler 2011", page=276, text="20260906_155136.jpg", topo="20260906_155152.jpg", wallp="20260906_155202.jpg", gear="draws"),
    dict(slug="lueckenbuesser", name="Lückenbüßer", wall="Sass dla Crusc / Heiligkreuzkofel", massif="Fanes / Val Badia", aspect="W", grade="6a+", m=250, pitches=9, prot="ottima", approach="Santa Croce", descent="Rappel", fa="Hainz / Kehrer 2001", page=278, text="20260906_155217.jpg", topo="20260906_155224.jpg", wallp="20260906_155235.jpg", gear="draws"),
    dict(slug="banane", name="Banane", wall="Sass dla Crusc / Heiligkreuzkofel", massif="Fanes / Val Badia", aspect="W", grade="6b", m=280, pitches=10, prot="ottima", approach="Santa Croce", descent="Rappel", fa="Hainz / Astner 1998", page=280, text="20260906_155247.jpg", topo="20260906_155253.jpg", wallp="20260906_155235.jpg", gear="draws"),
]


def fr_to_display(grade: str) -> str:
    return grade.replace("obl.", "obl").strip()


def approach_min_guess(text: str) -> int:
    import re

    m = re.search(r"(\d+)\s*h\s*(\d+)", text)
    if m:
        return int(m.group(1)) * 60 + int(m.group(2))
    m = re.search(r"~?\s*(\d+)\s*min", text, re.I)
    if m:
        return int(m.group(1))
    m = re.search(r"(\d+)\s*h\b", text)
    if m:
        return int(m.group(1)) * 60
    return 45


def main():
    OUT_IMG.mkdir(parents=True, exist_ok=True)
    copied = {}
    inv_rows = []

    for r in ROUTES:
        slug = r["slug"]
        for role, key in [("text", "text"), ("topo", "topo"), ("wall", "wallp")]:
            src_name = r.get(key) or ""
            if not src_name:
                continue
            src = JPG / src_name
            if not src.exists():
                print("MISSING", src)
                continue
            dest_name = f"{slug}-{role}.jpg"
            dest = OUT_IMG / dest_name
            if src_name not in copied:
                shutil.copy2(src, dest)
                # if same source used for multiple roles/routes, copy once per dest
            else:
                shutil.copy2(src, dest)
            copied[f"{slug}-{role}"] = dest_name

    # Also keep sector overview photos with stable names
    extras = {
        "brenta-index": "20260906_153241.jpg",
        "brenta-map": "20260906_153249.jpg",
        "corna-rossa-intro": "20260906_153335.jpg",
        "corna-rossa-wall": "20260906_153341.jpg",
        "falzarego-map": "20260906_154547.jpg",
        "sella-wall-overview": "20260906_154153.jpg",
    }
    for name, src_name in extras.items():
        src = JPG / src_name
        if src.exists():
            shutil.copy2(src, OUT_IMG / f"_sector-{name}.jpg")

    # Emit JS
    packs = []
    rank = 200
    for r in ROUTES:
        rank += 1
        og, op = over_flags(r["grade"], r["pitches"])
        topo = f"{IMG_PREFIX}/{r['slug']}-topo.jpg" if r.get("topo") else ""
        wall = f"{IMG_PREFIX}/{r['slug']}-wall.jpg" if r.get("wallp") else ""
        text_img = f"{IMG_PREFIX}/{r['slug']}-text.jpg" if r.get("text") else ""
        photos = [p for p in [wall, text_img] if p]
        # Keep drawn topo empty when missing — text page is still in photos / conzTextImg
        am = approach_min_guess(r.get("approach", ""))
        prot = "plaisir" if r.get("prot") in ("S1", "ottima") else "plaisir"
        if r.get("prot") in ("SR2", "RS2", "S3"):
            prot_note = f"Conz protection {r['prot']} — bolted but check spacing / rock; take the book."
        else:
            prot_note = f"Conz: protezione {r.get('prot', 'bolted')} (purchased Dolomiti New Age). Rappel-ready stands where stated."

        rid = r.get("existing") or f"conz-{r['slug']}"
        grade_note = f"Conz *Dolomiti New Age* 2020: {r['grade']}, {r['m']} m, {r['pitches']} pitches."
        if r.get("fa"):
            grade_note += f" FA {r['fa']}."
        if r.get("page"):
            grade_note += f" Book p.{r['page']}."
        if r.get("notes"):
            grade_note += f" {r['notes']}"

        day = "sat"
        if r["pitches"] <= 6 and r["m"] <= 180:
            day = "sun"

        obj = {
            "id": rid,
            "rank": rank,
            "sourceBook": "conz-dolomiti-new-age",
            "name": r["name"],
            "wall": r["wall"],
            "massif": r["massif"],
            "day": day,
            "dayLabel": f"{'Sun' if day=='sun' else 'Sat'} · Conz {r['grade'].split('(')[0].strip()}",
            "drive": f"0:{am:02d} approach (book)",
            "approachMin": am,
            "via": "See Conz approach — valley base not locked",
            "aspect": r.get("aspect") or "?",
            "grade": fr_to_display(r["grade"]),
            "gradeNote": grade_note,
            "pitchCount": r["pitches"],
            "pitches": f"{r['pitches']} / ~{r['m']} m",
            "protection": prot,
            "protectionNote": prot_note,
            "why": f"From purchased Alessio Conz / Versante Sud *Dolomiti New Age*. {r.get('notes') or 'Modern bolted multi-pitch in the book’s plaisir selection.'}",
            "approach": r["approach"],
            "descent": r["descent"],
            "gear": [g.strip() for g in (r.get("gear") or "12 draws, Helmet, 60 m rope").replace("+", ",").split(",") if g.strip()]
            + (["Helmet"] if "Helmet" not in (r.get("gear") or "") else []),
            "weekend": "Confirm live weather and valley base before the Antonio/Martin trip.",
            "dont": [
                "Treat Conz topo photos as a free public topo",
                "Skip the obligatory grade",
            ],
            "neighbor": "",
            "topoPage": "Alessio Conz — Dolomiti New Age (Versante Sud, 2020)",
            "topoImg": topo,
            "wallImg": wall,
            "photos": photos,
            "map": "",
            "crowd": {"sat": 3, "sun": 2, "jam": 35},
            "conzTextImg": text_img,
        }
        if og:
            obj["overGrade"] = og
        if op:
            obj["overPitch"] = True

        packs.append(obj)
        inv_rows.append(
            f"| {r['name']} | {r['wall']} | {r['grade']} | {r['m']}/{r['pitches']} | "
            f"`{r.get('text','')}` / `{r.get('topo','')}` / `{r.get('wallp','')}` | "
            f"{'over' if og else 'in'} / {'overP' if op else 'ok'} |"
        )

    # JS emit
    def js_str(s: str) -> str:
        return json.dumps(s, ensure_ascii=False)

    lines = []
    lines.append("/* Conz / Versante Sud *Dolomiti New Age* (2020) — purchased guidebook import.")
    lines.append("   Photos: web/assets/topos/dolomites/guidebook/conz-new-age/")
    lines.append("   Lookup from phone photos 2026-09-06. Concat onto DOLOMITES_ROUTES. */")
    lines.append("(function () {")
    lines.append("  window.ROUTE_COORDS = window.ROUTE_COORDS || {};")
    lines.append("  window.ROUTE_PHOTOS = window.ROUTE_PHOTOS || {};")
    lines.append("  window.ROUTE_CROWD = window.ROUTE_CROWD || {};")
    lines.append("")
    lines.append("  function pack(r) {")
    lines.append("    const out = Object.assign(")
    lines.append("      {")
    lines.append('        region: "dolomites",')
    lines.append("        overGrade: false,")
    lines.append("        lift: false,")
    lines.append('        gear: ["60 m rope", "12–14 draws", "Helmet"],')
    lines.append("        dont: [],")
    lines.append("        photos: [],")
    lines.append('        wallImg: "",')
    lines.append('        topoImg: "",')
    lines.append("        crowd: { sat: 3, sun: 2, jam: 35 }")
    lines.append("      },")
    lines.append("      r")
    lines.append("    );")
    lines.append("    if (out.lat != null) window.ROUTE_COORDS[out.id] = { lat: out.lat, lng: out.lng };")
    lines.append("    if (out.photos && out.photos.length) window.ROUTE_PHOTOS[out.id] = out.photos;")
    lines.append("    window.ROUTE_CROWD[out.id] = out.crowd;")
    lines.append("    return out;")
    lines.append("  }")
    lines.append("")
    lines.append("  const conz = [")

    for obj in packs:
        lines.append("    pack({")
        for k, v in obj.items():
            if k == "crowd":
                lines.append(f"      crowd: {{ sat: {v['sat']}, sun: {v['sun']}, jam: {v['jam']} }},")
            elif k == "photos" or k == "gear" or k == "dont":
                arr = ", ".join(js_str(x) for x in v)
                lines.append(f"      {k}: [{arr}],")
            elif k == "overGrade" and v is True:
                lines.append("      overGrade: true,")
            elif k == "overGrade" and v == "partial":
                lines.append('      overGrade: "partial",')
            elif k == "overPitch" and v:
                lines.append("      overPitch: true,")
            elif isinstance(v, bool):
                lines.append(f"      {k}: {'true' if v else 'false'},")
            elif isinstance(v, int):
                lines.append(f"      {k}: {v},")
            else:
                lines.append(f"      {k}: {js_str(v)},")
        lines.append("    }),")

    lines.append("  ];")
    lines.append("")
    lines.append("  // Prefer Conz media when we already had a thinner public card (same id).")
    lines.append("  const byId = new Map((window.DOLOMITES_ROUTES || []).map((x) => [x.id, x]));")
    lines.append("  for (const c of conz) {")
    lines.append("    const prev = byId.get(c.id);")
    lines.append("    if (prev) {")
    lines.append("      if (c.topoImg) prev.topoImg = c.topoImg;")
    lines.append("      if (c.wallImg) prev.wallImg = c.wallImg;")
    lines.append("      if (c.photos && c.photos.length) {")
    lines.append("        prev.photos = c.photos;")
    lines.append("        window.ROUTE_PHOTOS[c.id] = c.photos;")
    lines.append("      }")
    lines.append('      prev.gradeNote = (prev.gradeNote || "") + " · " + (c.gradeNote || "");')
    lines.append('      prev.protectionNote = c.protectionNote || prev.protectionNote;')
    lines.append('      prev.sourceBook = "conz-dolomiti-new-age";')
    lines.append("    } else {")
    lines.append("      byId.set(c.id, c);")
    lines.append("    }")
    lines.append("  }")
    lines.append("  window.DOLOMITES_ROUTES = Array.from(byId.values());")
    lines.append("})();")
    lines.append("")

    OUT_JS.write_text("\n".join(lines), encoding="utf-8")

    inv = [
        "# Conz *Dolomiti New Age* — import inventory",
        "",
        "Source: phone photos of purchased Alessio Conz / Versante Sud guidebook (2020).",
        "Shoot date filenames: 2026-09-06. Duplicates: clearer frame kept as `*-text/topo/wall.jpg`.",
        "",
        f"Routes imported: **{len(ROUTES)}**",
        f"Image folder: `{OUT_IMG.relative_to(ROOT).as_posix()}`",
        f"Catalog: `web/dolomites-conz.js`",
        "",
        "| Route | Wall | Grade (FR) | m/pitches | text/topo/wall raw | grade/pitch lock |",
        "|---|---|---|---|---|---|",
        *inv_rows,
        "",
        "## Duplicate policy",
        "- Prefer sharper / less glare twin when two shots of the same page exist.",
        "- Shared wall overviews (Corna Rossa, Sass dla Crusc) are reused across sibling lines.",
        "",
        "## Not imported as routes",
        "- Brenta / Falzarego sector index maps (kept as `_sector-*.jpg`).",
        "- Via ferrata pages if present in other shoots (none primary in this zip’s climbing cards).",
        "",
    ]
    INV.write_text("\n".join(inv), encoding="utf-8")
    print(f"copied images into {OUT_IMG}")
    print(f"wrote {OUT_JS}")
    print(f"wrote {INV}")
    print(f"routes: {len(ROUTES)}")


if __name__ == "__main__":
    main()
