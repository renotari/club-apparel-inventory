<?php
/**
 * Export Excel endpoint.
 * GET /api/export_magazzino.php       — export anno corrente
 * GET /api/export_magazzino.php?anno=YYYY — export anno specifico
 */

require_once __DIR__ . '/../vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];

require_once __DIR__ . '/../includes/auth_check.php';

if ($method !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Metodo non consentito']);
    exit;
}

use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;

$anno = (int)($_GET['anno'] ?? date('Y'));

$spreadsheet = new Spreadsheet();

// ============================================================
// FOGLIO 1 — Magazzino (stato attuale)
// ============================================================
$sheet1 = $spreadsheet->getActiveSheet();
$sheet1->setTitle('Magazzino');

$headers1 = ['Articolo', 'Codice', 'Marca', 'Categoria', 'Taglia', 'Giacenza',
             'Prezzo acquisto', 'Prezzo vendita', 'Valore'];
foreach ($headers1 as $i => $h) {
    $colLetter = Coordinate::stringFromColumnIndex($i + 1);
    $sheet1->setCellValue("{$colLetter}1", $h);
    $sheet1->getStyle("{$colLetter}1")->getFont()->setBold(true);
}

$sql = "SELECT a.nome, a.codice, m.nome AS marca, c.nome AS categoria,
               tg.etichetta AS taglia, COALESCE(g.quantita, 0) AS giacenza,
               a.prezzo_acquisto, a.prezzo_vendita
        FROM articoli a
        JOIN marche m ON a.marca_id = m.id
        JOIN categorie c ON a.categoria_id = c.id
        JOIN varianti v ON v.articolo_id = a.id AND v.attiva = 1
        JOIN taglie tg ON v.taglia_id = tg.id
        LEFT JOIN giacenza g ON g.variante_id = v.id
        WHERE a.attivo = 1
        ORDER BY a.ordine_visualizzazione, a.id, tg.ordinamento";
$stmt = $pdo->query($sql);
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

$row = 2;
$totale = 0;

foreach ($rows as $r) {
    $giacenza = (int)$r['giacenza'];
    $valore = null;
    if ($r['prezzo_acquisto'] !== null) {
        $valore = $giacenza * (float)$r['prezzo_acquisto'];
        $totale += $valore;
    }

    $sheet1->setCellValue("A{$row}", $r['nome']);
    $sheet1->setCellValue("B{$row}", $r['codice']);
    $sheet1->setCellValue("C{$row}", $r['marca']);
    $sheet1->setCellValue("D{$row}", $r['categoria']);
    $sheet1->setCellValue("E{$row}", $r['taglia']);
    $sheet1->setCellValue("F{$row}", $giacenza);
    $sheet1->setCellValue("G{$row}", $r['prezzo_acquisto']);
    $sheet1->setCellValue("H{$row}", $r['prezzo_vendita']);
    $sheet1->setCellValue("I{$row}", $valore);

    // Yellow if price missing
    if ($r['prezzo_acquisto'] === null) {
        $sheet1->getStyle("I{$row}")->getFill()
            ->setFillType(Fill::FILL_SOLID)
            ->getStartColor()->setRGB('FFFF00');
    }

    $row++;
}

// Total row
$sheet1->setCellValue("A{$row}", 'TOTALE');
$sheet1->getStyle("A{$row}")->getFont()->setBold(true);
$sheet1->setCellValue("I{$row}", $totale);
$sheet1->getStyle("I{$row}")->getFont()->setBold(true);

// ============================================================
// FOGLIO 2 — Movimenti (anno)
// ============================================================
$sheet2 = $spreadsheet->createSheet();
$sheet2->setTitle("Movimenti $anno");

$headers2 = ['ID Testata', 'Data', 'Tipo', 'Socio', 'Categoria socio', 'Note',
             'Articolo', 'Codice', 'Taglia', 'Quantità', 'Prezzo acquisto riga',
             'Prezzo vendita riga', 'Tassa sociale', 'Registrato il'];
foreach ($headers2 as $i => $h) {
    $colLetter = Coordinate::stringFromColumnIndex($i + 1);
    $sheet2->setCellValue("{$colLetter}1", $h);
    $sheet2->getStyle("{$colLetter}1")->getFont()->setBold(true);
}

$movSql = "SELECT t.id AS testata_id, t.data_movimento, t.tipo, t.socio, t.note, t.creato_il,
                  cs.nome AS categoria_socio,
                  r.quantita, r.prezzo_acquisto AS r_pa, r.prezzo_vendita AS r_pv, r.tassa_sociale,
                  a.nome AS articolo, a.codice, tg.etichetta AS taglia
           FROM movimenti_testata t
           JOIN movimenti_righe r ON r.testata_id = t.id
           JOIN varianti v ON r.variante_id = v.id
           JOIN articoli a ON v.articolo_id = a.id
           JOIN taglie tg ON v.taglia_id = tg.id
           LEFT JOIN categorie_soci cs ON t.categoria_socio_id = cs.id
           WHERE YEAR(t.data_movimento) = :anno
           ORDER BY t.data_movimento DESC, t.id DESC, r.id";
$movStmt = $pdo->prepare($movSql);
$movStmt->execute([':anno' => $anno]);
$movRows = $movStmt->fetchAll(PDO::FETCH_ASSOC);

$row = 2;
foreach ($movRows as $mr) {
    $sheet2->setCellValue("A{$row}", $mr['testata_id']);
    $sheet2->setCellValue("B{$row}", $mr['data_movimento']);
    $sheet2->setCellValue("C{$row}", $mr['tipo']);
    $sheet2->setCellValue("D{$row}", $mr['socio']);
    $sheet2->setCellValue("E{$row}", $mr['categoria_socio']);
    $sheet2->setCellValue("F{$row}", $mr['note']);
    $sheet2->setCellValue("G{$row}", $mr['articolo']);
    $sheet2->setCellValue("H{$row}", $mr['codice']);
    $sheet2->setCellValue("I{$row}", $mr['taglia']);
    $sheet2->setCellValue("J{$row}", $mr['quantita']);
    $sheet2->setCellValue("K{$row}", $mr['r_pa']);
    $sheet2->setCellValue("L{$row}", $mr['r_pv']);
    $sheet2->setCellValue("M{$row}", $mr['tassa_sociale'] ? 'Sì' : 'No');
    $sheet2->setCellValue("N{$row}", $mr['creato_il']);
    $row++;
}

// ============================================================
// FOGLIO 3 — Catalogo (anagrafica)
// ============================================================
$sheet3 = $spreadsheet->createSheet();
$sheet3->setTitle('Catalogo');

$headers3 = ['Articolo', 'Codice', 'Marca', 'Categoria', 'Gruppo taglie',
             'Prezzo acquisto', 'Prezzo vendita', 'Ordine', 'Attivo'];
foreach ($headers3 as $i => $h) {
    $colLetter = Coordinate::stringFromColumnIndex($i + 1);
    $sheet3->setCellValue("{$colLetter}1", $h);
    $sheet3->getStyle("{$colLetter}1")->getFont()->setBold(true);
}

$catSql = "SELECT a.nome, a.codice, m.nome AS marca, c.nome AS categoria,
                  gt.nome AS gruppo_taglie, a.prezzo_acquisto, a.prezzo_vendita,
                  a.ordine_visualizzazione, a.attivo
           FROM articoli a
           JOIN marche m ON a.marca_id = m.id
           JOIN categorie c ON a.categoria_id = c.id
           JOIN gruppi_taglie gt ON a.gruppo_taglie_id = gt.id
           ORDER BY a.ordine_visualizzazione, a.id";
$catStmt = $pdo->query($catSql);
$catRows = $catStmt->fetchAll(PDO::FETCH_ASSOC);

$row = 2;
foreach ($catRows as $cr) {
    $sheet3->setCellValue("A{$row}", $cr['nome']);
    $sheet3->setCellValue("B{$row}", $cr['codice']);
    $sheet3->setCellValue("C{$row}", $cr['marca']);
    $sheet3->setCellValue("D{$row}", $cr['categoria']);
    $sheet3->setCellValue("E{$row}", $cr['gruppo_taglie']);
    $sheet3->setCellValue("F{$row}", $cr['prezzo_acquisto']);
    $sheet3->setCellValue("G{$row}", $cr['prezzo_vendita']);
    $sheet3->setCellValue("H{$row}", $cr['ordine_visualizzazione']);
    $sheet3->setCellValue("I{$row}", $cr['attivo'] ? 'Sì' : 'No');

    // Grey background for deactivated
    if (!$cr['attivo']) {
        $sheet3->getStyle("A{$row}:I{$row}")->getFill()
            ->setFillType(Fill::FILL_SOLID)
            ->getStartColor()->setRGB('D9D9D9');
    }

    $row++;
}

// ============================================================
// Output
// ============================================================
$filename = 'magazzino_' . date('Y-m-d') . '.xlsx';

header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
header("Content-Disposition: attachment; filename=\"$filename\"");
header('Cache-Control: max-age=0');

$writer = new Xlsx($spreadsheet);
$writer->save('php://output');
exit;
