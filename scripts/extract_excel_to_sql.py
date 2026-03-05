#!/usr/bin/env python3
"""
Estrae dati reali dal foglio Excel vestiario e genera seed_real.sql.

Uso: python scripts/extract_excel_to_sql.py
Input:  specs/vestiario 2026_4_3.xlsx
Output: sql/seed_real.sql
"""

import os
import re
from datetime import datetime
from collections import OrderedDict

import openpyxl

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXCEL_PATH = os.path.join(BASE_DIR, "specs", "vestiario 2026_4_3.xlsx")
OUTPUT_PATH = os.path.join(BASE_DIR, "sql", "seed_real.sql")


def clean_name(name):
    """Pulisce il nome articolo rimuovendo newline e spazi extra."""
    if not name:
        return name
    return re.sub(r'\s+', ' ', str(name).replace('\n', ' ')).strip()


def sql_str(val):
    """Escape e quota un valore stringa per SQL."""
    if val is None:
        return "NULL"
    s = str(val).replace("'", "''")
    return f"'{s}'"


def sql_val(val):
    """Formatta un valore per SQL (numeri, stringhe, NULL)."""
    if val is None:
        return "NULL"
    if isinstance(val, (int, float)):
        if isinstance(val, float) and val == int(val):
            return str(int(val))
        return str(val)
    return sql_str(val)


def sql_decimal(val):
    """Formatta un valore decimale per SQL."""
    if val is None or val == 0:
        return "NULL"
    return f"{float(val):.2f}"


# ---------------------------------------------------------------------------
# Definizioni dati (mappati manualmente dal foglio analizzato)
# ---------------------------------------------------------------------------

# Marche
MARCHE = OrderedDict([
    (1, "Assos"),
    (2, "Decathlon"),
    (3, "Domyos"),
    (4, "Altro"),
])

# Categorie
CATEGORIE = OrderedDict([
    (1, "Guanti"),
    (2, "Accessori"),
    (3, "Strada/MTB"),
    (4, "Trial/MTB"),
    (5, "Altro"),
])

# Gruppi taglie
GRUPPI_TAGLIE = OrderedDict([
    (1, ("Guanti", "alpha", "Taglie guanti: 7A-3XL")),
    (2, ("Accessori", "alpha", "Taglie accessori: 12A-2XL")),
    (3, ("Strada/Trial", "alpha", "Taglie strada/trial: 6A-3XL")),
    (4, ("Calze", "shoe_eu", "Taglie calze scarpa EU")),
])

# Taglie per gruppo
TAGLIE_PER_GRUPPO = {
    1: ["7A", "8A", "10A", "12A", "XXS", "XS", "S", "M", "L", "XL", "2XL", "3XL"],
    2: ["12A", "XXS", "XS", "S", "M", "L", "XL", "2XL"],
    3: ["6A", "8A", "10A", "12A", "XXS", "XS", "S", "M", "L", "XL", "2XL", "3XL"],
    4: ["35-38", "39-42", "43-46"],
}

# Categorie soci (dal foglio Tassa 2026 e Uscite)
CATEGORIE_SOCI = OrderedDict([
    (1, ("U7", 1)),
    (2, ("U9", 2)),
    (3, ("U11", 3)),
    (4, ("U13", 4)),
    (5, ("U15", 5)),
    (6, ("U17", 6)),
    (7, ("U19", 7)),
    (8, ("Attivi Adulti", 8)),   # M nel foglio
    (9, ("Monitori", 9)),        # C nel foglio
])

# Mapping categoria socio: sigla foglio -> id
CAT_SOCIO_MAP = {
    "U7": 1, "U9": 2, "U11": 3, "U13": 4, "U15": 5,
    "U17": 6, "U19": 7, "M": 8, "C": 9,
}

# Articoli dal foglio Uscite (colonne F-AD) + Entrate extra
# (col_letter, nome, marca_id, categoria_id, gruppo_taglie_id, prezzo_vendita)
# Colonne Uscite: F=Guanti estivi, G=Guanti Decathlon, ...
ARTICOLI_USCITE = [
    # Guanti (cols F, G, H)
    ("F", "Guanti estivi Assos", 1, 1, 1, 24),
    ("G", "Guanti Decathlon", 2, 1, 1, 15),
    ("H", "Guanti Invernali Assos", 1, 1, 1, 40),
    # Accessori (cols I, J)
    ("I", "Manicotti Assos", 1, 2, 2, 24),
    ("J", "Calze Assos", 1, 2, 4, 8),  # shoe_eu group
    # Strada/MTB (cols K-S)
    ("K", "Giacca Primavera", 1, 3, 3, 80),
    ("L", "Giacca Inverno", 1, 3, 3, 115),
    ("M", "Maglia Estiva Uomo", 1, 3, 3, 65),
    ("N", "Maglia Estiva Donna", 1, 3, 3, 65),
    ("O", "Vest antivento", 1, 3, 3, 50),
    ("P", "Calzamaglia Uomo", 1, 3, 3, 100),
    ("Q", "Calzamaglia Donna", 1, 3, 3, 100),
    ("R", "Pantaloncini Summer Uomo", 1, 3, 3, 65),
    ("S", "Pantaloncini Summer Donna", 1, 3, 3, 65),
    # Trial/MTB (cols T-X)
    ("T", "Maglia Tactica", 1, 4, 3, 46),
    ("U", "Pantaloncini Zeppelin", 1, 4, 3, 70),
    ("V", "Pantaloncini Trial Domyos Uomo", 3, 4, 3, 24),
    ("W", "t-shirt", 4, 4, 3, 34),
    ("X", "Pantaloncini Trial Decathlon", 2, 4, 3, 20),
    # Altro (cols Y-AD)
    ("Y", "Sottopantalone", 4, 5, 3, 27),
    # Z is 0 in header, skip
    ("AA", "T-Shirt VC3VB", 4, 5, 3, 20),
    ("AB", "Argo Plus MTB", 4, 5, 3, 35),
    # AC is 0, skip
    ("AD", "ARX Plus BDC", 4, 5, 3, 65),
]

# Articoli extra solo nel foglio Entrate (cols W-AC, AI)
ARTICOLI_ENTRATE_EXTRA = [
    ("W_E", "Maglia Bambino Zaffiro", 4, 3, 3, 30),    # col W Entrate
    ("X_E", "Salopette Bambino", 4, 3, 3, 40),          # col X Entrate
    ("Y_E", "Maglia Adulto Smeraldo", 4, 3, 3, 42),     # col Y Entrate
    ("Z_E", "Salopette new classic", 4, 3, 3, 56),       # col Z Entrate
    ("AA_E", "Glet", 4, 3, 3, 49),                       # col AA Entrate
    ("AB_E", "Maglia invernale", 4, 3, 3, 60),           # col AB Entrate
    ("AC_E", "Calzamaglia A191", 4, 3, 3, 65),           # col AC Entrate
    ("AI_E", "pantaloncini", 4, 4, 3, None),             # col AI Entrate - no price in row 7
]


def build_articoli_list():
    """Costruisce la lista completa di articoli con ID sequenziali."""
    articles = []
    art_id = 0
    for col, nome, marca, cat, grp, prezzo in ARTICOLI_USCITE:
        art_id += 1
        articles.append((art_id, col, nome, marca, cat, grp, prezzo))
    for col, nome, marca, cat, grp, prezzo in ARTICOLI_ENTRATE_EXTRA:
        art_id += 1
        articles.append((art_id, col, nome, marca, cat, grp, prezzo))
    return articles


def build_taglia_id_map():
    """Costruisce mappa (gruppo_id, etichetta) -> taglia_id globale."""
    taglia_map = {}
    tid = 0
    for gid, labels in TAGLIE_PER_GRUPPO.items():
        for label in labels:
            tid += 1
            taglia_map[(gid, label)] = tid
    return taglia_map


# Colonne del foglio Magazzino: lettera -> indice articolo in ARTICOLI_USCITE
# Magazzino ha stesse colonne di Uscite (B-AD) ma con offset diverso
# Guanti: B=F, C=G, D=H   Accessori: G=I, H=J
# Strada: K-S stesse   Trial: T-X stesse   Altro: Y-AD stesse
MAG_COL_TO_USCITE_COL = {
    'B': 'F', 'C': 'G', 'D': 'H',  # Guanti
    'G': 'I', 'H': 'J',             # Accessori (Manicotti, Calze)
    'K': 'K', 'L': 'L', 'M': 'M', 'N': 'N', 'O': 'O',
    'P': 'P', 'Q': 'Q', 'R': 'R', 'S': 'S',  # Strada
    'T': 'T', 'U': 'U', 'V': 'V', 'W': 'W', 'X': 'X',  # Trial
    'Y': 'Y', 'AA': 'AA', 'AB': 'AB', 'AD': 'AD',  # Altro
}

# Taglie del Magazzino: per Guanti (col A rows 6-17), Accessori (col F rows 9-16),
# Strada/Trial/Altro (col J rows 6-17)
# Guanti row mapping: row 6=7A, 7=8A, 8=10A, 9=12A, 10=XXS, ...
MAG_GUANTI_SIZES = {6: '7A', 7: '8A', 8: '10A', 9: '12A', 10: 'XXS', 11: 'XS',
                    12: 'S', 13: 'M', 14: 'L', 15: 'XL', 16: '2XL', 17: '3XL'}
MAG_ACCESSORI_SIZES = {9: '12A', 10: 'XXS', 11: 'XS', 12: 'S', 13: 'M',
                       14: 'L', 15: 'XL', 16: '2XL'}
MAG_STRADA_SIZES = {6: '6A', 7: '8A', 8: '10A', 9: '12A', 10: 'XXS', 11: 'XS',
                    12: 'S', 13: 'M', 14: 'L', 15: 'XL', 16: '2XL', 17: '3XL'}
# Calze nel Magazzino usano taglie alpha (H col), non shoe_eu!
# Ma le Calze usano shoe_eu nel DB. Il Magazzino mostra 0 per tutte le taglie calze.
MAG_CALZE_SIZES = {10: 'XXS', 11: 'XS', 12: 'S', 13: 'M', 14: 'L', 15: 'XL', 16: '2XL'}


def normalize_size(size_str):
    """Normalizza taglia: XXL -> 2XL, ecc."""
    s = str(size_str).strip().upper()
    if s == 'XXL':
        return '2XL'
    # Preserve mixed case for standard sizes
    return str(size_str).strip()


def parse_calze_taglia(raw_size):
    """Converte taglia calze dal foglio Uscite (es '43 46') a formato DB ('43-46')."""
    if not raw_size:
        return None
    s = str(raw_size).strip()
    # Handle formats like "43 46", "39 42", "35 38"
    m = re.match(r'(\d+)\s+(\d+)', s)
    if m:
        return f"{m.group(1)}-{m.group(2)}"
    return s


def load_excel():
    """Carica il workbook Excel."""
    return openpyxl.load_workbook(EXCEL_PATH, data_only=True)


def extract_magazzino_stock(wb, articles, taglia_map):
    """Estrae giacenza corrente dal foglio Magazzino."""
    ws = wb['Magazzino']
    col_to_art = {}
    for art_id, col, nome, marca, cat, grp, prezzo in articles:
        if col in MAG_COL_TO_USCITE_COL.values():
            col_to_art[col] = (art_id, grp)

    # Reverse map: magazzino column -> (art_id, grp)
    mag_to_art = {}
    for mcol, ucol in MAG_COL_TO_USCITE_COL.items():
        if ucol in col_to_art:
            mag_to_art[mcol] = col_to_art[ucol]

    stock = {}  # (art_id, taglia_etichetta) -> qty

    for row_idx in range(6, 18):  # rows 6-17
        for cell in ws[row_idx]:
            if cell.value is None:
                continue
            col_letter = cell.column_letter
            # Multi-letter columns
            if cell.column > 26:
                col_letter = chr(64 + (cell.column - 1) // 26) + chr(65 + (cell.column - 1) % 26)

            if col_letter not in mag_to_art:
                continue

            art_id, grp = mag_to_art[col_letter]
            qty = cell.value
            if not isinstance(qty, (int, float)):
                continue
            qty = int(qty)

            # Determine size based on article group and row
            if col_letter in ('B', 'C', 'D'):  # Guanti
                size = MAG_GUANTI_SIZES.get(row_idx)
            elif col_letter == 'G':  # Manicotti
                size = MAG_ACCESSORI_SIZES.get(row_idx)
            elif col_letter == 'H':  # Calze - skip, all 0 and uses shoe_eu
                continue
            else:  # Strada/Trial/Altro
                size = MAG_STRADA_SIZES.get(row_idx)

            if size:
                stock[(art_id, size)] = qty

    return stock


def extract_entrate_magazzino(wb, articles, taglia_map):
    """Estrae le entrate iniziali (righe Magazzino) dal foglio Entrate."""
    ws = wb['Entrate']

    # Map col letters in Entrate to article columns
    # Entrate has same article columns as Uscite for N-V (Strada)
    # Plus extra cols W-AC, AD-AI
    entrate_col_map = {}
    for art_id, col, nome, marca, cat, grp, prezzo in articles:
        if not col.endswith('_E'):
            # Standard columns shared with Uscite
            entrate_col_map[col] = (art_id, grp)
        else:
            # Extra Entrate columns: strip _E suffix
            real_col = col.replace('_E', '')
            entrate_col_map[real_col] = (art_id, grp)

    # Also add T-Shirt VC3VB = col AL in Entrate
    for art_id, col, nome, marca, cat, grp, prezzo in articles:
        if nome == "T-Shirt VC3VB":
            entrate_col_map['AL'] = (art_id, grp)
        if nome == "Argo Plus MTB":
            entrate_col_map['AM'] = (art_id, grp)
        if nome == "ARX Plus BDC":
            entrate_col_map['AO'] = (art_id, grp)

    entrate = []  # list of (art_id, grp, size_label, qty)

    # Rows 8-19 are "Magazzino" entries
    # Sizes come from column M (Strada) or B (Guanti) or H (Accessori)
    entrate_sizes = {
        8: {'guanti': '7A', 'accessori': None, 'strada': '6A'},
        9: {'guanti': '8A', 'accessori': None, 'strada': '8A'},
        10: {'guanti': '10A', 'accessori': None, 'strada': '10A'},
        11: {'guanti': '12A', 'accessori': None, 'strada': '12A'},
        12: {'guanti': 'XXS', 'accessori': 'XXS', 'strada': 'XXS'},
        13: {'guanti': 'XS', 'accessori': 'XS', 'strada': 'XS'},
        14: {'guanti': 'S', 'accessori': 'S', 'strada': 'S'},
        15: {'guanti': 'M', 'accessori': 'M', 'strada': 'M'},
        16: {'guanti': 'L', 'accessori': 'L', 'strada': 'L'},
        17: {'guanti': 'XL', 'accessori': 'XL', 'strada': 'XL'},
        18: {'guanti': '2XL', 'accessori': '2XL', 'strada': '2XL'},
        19: {'guanti': None, 'accessori': None, 'strada': '3XL'},
    }

    for row_idx in range(8, 20):
        for cell in ws[row_idx]:
            if cell.value is None:
                continue
            col_letter = cell.column_letter
            if cell.column > 26:
                first = (cell.column - 1) // 26
                second = (cell.column - 1) % 26
                col_letter = chr(64 + first) + chr(65 + second)

            if col_letter not in entrate_col_map:
                continue

            art_id, grp = entrate_col_map[col_letter]
            qty = cell.value
            if not isinstance(qty, (int, float)) or qty == 0:
                continue
            qty = int(qty)

            sizes = entrate_sizes.get(row_idx, {})
            if col_letter in ('C', 'D', 'E'):  # Guanti in Entrate
                size = sizes.get('guanti')
            elif col_letter in ('I', 'J'):  # Accessori
                size = sizes.get('accessori')
            else:  # Everything else = strada sizes
                size = sizes.get('strada')

            if size and qty > 0:
                entrate.append((art_id, grp, size, qty))

    return entrate


def extract_uscite(wb, articles):
    """Estrae i movimenti uscita dal foglio Uscite."""
    ws = wb['Uscite']

    # Map column letter -> (art_id, grp)
    col_to_art = {}
    for art_id, col, nome, marca, cat, grp, prezzo in articles:
        if not col.endswith('_E'):
            col_to_art[col] = (art_id, grp)

    uscite = []  # list of dicts with keys: socio, categoria, data, righe[], tassa_sociale, note

    for row_idx in range(7, 1001):
        row_cells = {}
        for cell in ws[row_idx]:
            if cell.value is not None:
                col_letter = cell.column_letter
                if cell.column > 26:
                    first = (cell.column - 1) // 26
                    second = (cell.column - 1) % 26
                    col_letter = chr(64 + first) + chr(65 + second)
                row_cells[col_letter] = cell.value

        if 'B' not in row_cells:
            # Check if it's the summary row (has numeric values in article cols)
            if any(isinstance(row_cells.get(c), (int, float)) for c in ('J', 'K', 'M')):
                continue  # Skip summary row
            continue

        socio_cognome = str(row_cells.get('B', '')).strip()
        socio_nome = str(row_cells.get('C', '')).strip() if row_cells.get('C') else ''

        # Skip header rows
        if socio_cognome in ('Nominativo', 'Cognome', 'Colonna1'):
            continue

        socio = f"{socio_cognome} {socio_nome}".strip() if socio_nome else socio_cognome

        cat_raw = row_cells.get('D')
        cat_socio_id = CAT_SOCIO_MAP.get(str(cat_raw).strip()) if cat_raw else None

        data_raw = row_cells.get('E')
        if not isinstance(data_raw, datetime):
            continue

        data_mov = data_raw.strftime('%Y-%m-%d')

        # Check tassa sociale (col AE)
        tassa_raw = row_cells.get('AE', '')
        tassa_sociale = 0
        if tassa_raw and str(tassa_raw).startswith('T'):
            tassa_sociale = 1

        # Note (col AH)
        note = row_cells.get('AH')

        # Extract article/size pairs
        righe = []
        for col_letter, (art_id, grp) in col_to_art.items():
            val = row_cells.get(col_letter)
            if val is None or val == 0:
                continue
            size_str = str(val).strip()
            if not size_str:
                continue

            # Special handling for Calze (shoe_eu sizes)
            if grp == 4:  # shoe_eu group (Calze)
                size_str = parse_calze_taglia(size_str)
                if not size_str:
                    continue
            else:
                size_str = normalize_size(size_str)
            righe.append((art_id, grp, size_str, 1))

        if righe:
            uscite.append({
                'socio': socio,
                'categoria_socio_id': cat_socio_id,
                'data': data_mov,
                'tassa_sociale': tassa_sociale,
                'note': note,
                'righe': righe,
            })

    return uscite


def generate_sql():
    """Genera il file seed_real.sql completo."""
    wb = load_excel()
    articles = build_articoli_list()
    taglia_map = build_taglia_id_map()

    lines = []
    lines.append("-- Seed dati reali — Club Magazzino Vestiario")
    lines.append(f"-- Generato da extract_excel_to_sql.py il {datetime.now().strftime('%Y-%m-%d %H:%M')}")
    lines.append(f"-- Fonte: specs/vestiario 2026_4_3.xlsx")
    lines.append("")

    # --- MARCHE ---
    lines.append("-- MARCHE")
    vals = ", ".join(f"\n({mid}, {sql_str(nome)}, 1)" for mid, nome in MARCHE.items())
    lines.append(f"INSERT INTO marche (id, nome, attiva) VALUES{vals};")
    lines.append("")

    # --- CATEGORIE ---
    lines.append("-- CATEGORIE")
    vals = ", ".join(f"\n({cid}, {sql_str(nome)}, 1)" for cid, nome in CATEGORIE.items())
    lines.append(f"INSERT INTO categorie (id, nome, attiva) VALUES{vals};")
    lines.append("")

    # --- GRUPPI TAGLIE ---
    lines.append("-- GRUPPI TAGLIE")
    vals = ", ".join(
        f"\n({gid}, {sql_str(nome)}, {sql_str(tipo)}, {sql_str(desc)})"
        for gid, (nome, tipo, desc) in GRUPPI_TAGLIE.items()
    )
    lines.append(f"INSERT INTO gruppi_taglie (id, nome, tipo, descrizione) VALUES{vals};")
    lines.append("")

    # --- TAGLIE ---
    lines.append("-- TAGLIE")
    tid = 0
    tag_vals = []
    for gid, labels in TAGLIE_PER_GRUPPO.items():
        for idx, label in enumerate(labels, 1):
            tid += 1
            tag_vals.append(f"\n({tid}, {gid}, {sql_str(label)}, {idx})")
    lines.append(f"INSERT INTO taglie (id, gruppo_id, etichetta, ordinamento) VALUES{', '.join(tag_vals)};")
    lines.append("")

    # --- MAPPING MARCA-CATEGORIA ---
    lines.append("-- MAPPING MARCA-CATEGORIA")
    # We need mappings for each unique (marca, categoria) pair used by articles
    seen_mappings = set()
    map_vals = []
    map_id = 0
    for art_id, col, nome, marca, cat, grp, prezzo in articles:
        key = (marca, cat)
        if key not in seen_mappings:
            seen_mappings.add(key)
            map_id += 1
            map_vals.append(f"\n({map_id}, {marca}, {cat}, {grp})")
    lines.append(f"INSERT INTO mapping_marca_categoria (id, marca_id, categoria_id, gruppo_taglie_id) VALUES{', '.join(map_vals)};")
    lines.append("")

    # --- CATEGORIE SOCI ---
    lines.append("-- CATEGORIE SOCI")
    vals = ", ".join(
        f"\n({csid}, {sql_str(nome)}, {ord_}, 1)"
        for csid, (nome, ord_) in CATEGORIE_SOCI.items()
    )
    lines.append(f"INSERT INTO categorie_soci (id, nome, ordinamento, attiva) VALUES{vals};")
    lines.append("")

    # --- ARTICOLI ---
    lines.append("-- ARTICOLI")
    art_vals = []
    for art_id, col, nome, marca, cat, grp, prezzo in articles:
        code = f"REAL-{art_id:03d}"
        pv = sql_decimal(prezzo)
        # prezzo_acquisto not in the sheet, set NULL
        art_vals.append(
            f"\n({art_id}, {sql_str(code)}, {sql_str(nome)}, {marca}, {cat}, {grp}, "
            f"NULL, {pv}, {art_id}, 1)"
        )
    lines.append(f"INSERT INTO articoli (id, codice, nome, marca_id, categoria_id, gruppo_taglie_id, "
                 f"prezzo_acquisto, prezzo_vendita, ordine_visualizzazione, attivo) VALUES{', '.join(art_vals)};")
    lines.append("")

    # --- STORICO PREZZI ---
    lines.append("-- STORICO PREZZI")
    sp_vals = []
    for art_id, col, nome, marca, cat, grp, prezzo in articles:
        if prezzo and prezzo > 0:
            sp_vals.append(f"\n({art_id}, 'vendita', {float(prezzo):.2f}, '2026-01-01 00:00:00', NULL)")
    if sp_vals:
        lines.append(f"INSERT INTO storico_prezzi (articolo_id, tipo, prezzo, valido_dal, valido_al) VALUES{', '.join(sp_vals)};")
    lines.append("")

    # --- VARIANTI e GIACENZA ---
    # Build variants from magazzino stock data
    stock = extract_magazzino_stock(wb, articles, taglia_map)

    # Also need variants for Calze (shoe_eu) - all 0 in magazzino
    # And for entrate-only articles
    entrate = extract_entrate_magazzino(wb, articles, taglia_map)

    # Collect all needed (art_id, grp, size) combinations
    all_variants = set()

    # From magazzino stock
    for (art_id, size), qty in stock.items():
        # Find article's group
        for a_id, col, nome, marca, cat, grp, prezzo in articles:
            if a_id == art_id:
                all_variants.add((art_id, grp, size))
                break

    # From entrate
    for art_id, grp, size, qty in entrate:
        all_variants.add((art_id, grp, size))

    # From uscite (to make sure all moved variants exist)
    uscite = extract_uscite(wb, articles)
    for mov in uscite:
        for art_id, grp, size, qty in mov['righe']:
            all_variants.add((art_id, grp, size))

    # Also add Calze shoe_eu variants (35-38, 39-42, 43-46)
    calze_art_id = None
    for art_id, col, nome, marca, cat, grp, prezzo in articles:
        if nome == "Calze Assos":
            calze_art_id = art_id
            break
    if calze_art_id:
        for size in ["35-38", "39-42", "43-46"]:
            all_variants.add((calze_art_id, 4, size))

    # Sort variants for deterministic output
    sorted_variants = sorted(all_variants)

    # Assign variant IDs
    variant_id_map = {}  # (art_id, size) -> variant_id
    var_id = 0
    var_vals = []
    for art_id, grp, size in sorted_variants:
        taglia_id = taglia_map.get((grp, size))
        if taglia_id is None:
            print(f"WARNING: No taglia for group={grp} size={size} (article {art_id})")
            continue
        var_id += 1
        variant_id_map[(art_id, size)] = var_id
        var_vals.append(f"\n({var_id}, {art_id}, {taglia_id}, 1)")

    lines.append("-- VARIANTI")
    lines.append(f"INSERT INTO varianti (id, articolo_id, taglia_id, attiva) VALUES{', '.join(var_vals)};")
    lines.append("")

    # --- GIACENZA ---
    lines.append("-- GIACENZA")
    giac_vals = []
    for (art_id, grp, size) in sorted_variants:
        vid = variant_id_map.get((art_id, size))
        if vid is None:
            continue
        qty = stock.get((art_id, size), 0)
        giac_vals.append(f"\n({vid}, {qty})")
    lines.append(f"INSERT INTO giacenza (variante_id, quantita) VALUES{', '.join(giac_vals)};")
    lines.append("")

    # --- MOVIMENTI: ENTRATE INIZIALI ---
    lines.append("-- MOVIMENTI TESTATA: Entrate iniziali (magazzino)")
    testata_id = 0

    # Group entrate by a single testata (all are initial stock)
    testata_id += 1
    lines.append(f"INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES")
    lines.append(f"({testata_id}, 'entrata', NULL, NULL, 'Carico iniziale magazzino', '2026-01-01');")
    lines.append("")

    # Entrate righe
    lines.append("-- MOVIMENTI RIGHE: Entrate iniziali")
    riga_id = 0
    entrata_vals = []
    for art_id, grp, size, qty in entrate:
        vid = variant_id_map.get((art_id, size))
        if vid is None:
            print(f"WARNING: No variant for art={art_id} size={size}")
            continue
        riga_id += 1
        # Find article price
        art_prezzo = None
        for a_id, col, nome, marca, cat, a_grp, prezzo in articles:
            if a_id == art_id:
                art_prezzo = prezzo
                break
        pv = sql_decimal(art_prezzo)
        entrata_vals.append(f"\n({riga_id}, {testata_id}, {vid}, {qty}, NULL, {pv}, 0)")

    if entrata_vals:
        lines.append(f"INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES{', '.join(entrata_vals)};")
    lines.append("")

    # --- MOVIMENTI: USCITE ---
    lines.append("-- MOVIMENTI TESTATA + RIGHE: Uscite")

    for mov in uscite:
        testata_id += 1
        cat_id = f"{mov['categoria_socio_id']}" if mov['categoria_socio_id'] else "NULL"
        note_sql = sql_str(mov['note']) if mov['note'] else "NULL"

        lines.append(f"INSERT INTO movimenti_testata (id, tipo, socio, categoria_socio_id, note, data_movimento) VALUES")
        lines.append(f"({testata_id}, 'uscita', {sql_str(mov['socio'])}, {cat_id}, {note_sql}, '{mov['data']}');")

        riga_vals = []
        for art_id, grp, size, qty in mov['righe']:
            vid = variant_id_map.get((art_id, size))
            if vid is None:
                print(f"WARNING: No variant for art={art_id} size={size} in uscita {mov['socio']}")
                continue
            riga_id += 1
            # Find article price
            art_prezzo = None
            for a_id, col, nome, marca, cat, a_grp, prezzo in articles:
                if a_id == art_id:
                    art_prezzo = prezzo
                    break
            pv = sql_decimal(art_prezzo)
            riga_vals.append(f"\n({riga_id}, {testata_id}, {vid}, {qty}, NULL, {pv}, {mov['tassa_sociale']})")

        if riga_vals:
            lines.append(f"INSERT INTO movimenti_righe (id, testata_id, variante_id, quantita, prezzo_acquisto, prezzo_vendita, tassa_sociale) VALUES{', '.join(riga_vals)};")
        lines.append("")

    sql_content = "\n".join(lines)
    with open(OUTPUT_PATH, 'w', encoding='utf-8') as f:
        f.write(sql_content)

    print(f"Generated {OUTPUT_PATH}")
    print(f"  Marche: {len(MARCHE)}")
    print(f"  Categorie: {len(CATEGORIE)}")
    print(f"  Gruppi taglie: {len(GRUPPI_TAGLIE)}")
    print(f"  Taglie: {tid}")
    print(f"  Articoli: {len(articles)}")
    print(f"  Varianti: {var_id}")
    print(f"  Entrate iniziali: {len(entrate)} righe")
    print(f"  Uscite: {len(uscite)} movimenti, {riga_id} righe totali")


if __name__ == '__main__':
    generate_sql()
