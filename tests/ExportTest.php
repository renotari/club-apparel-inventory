<?php
/**
 * Test X01–X06: Export Excel
 */

namespace Tests;

use GuzzleHttp\Client;
use GuzzleHttp\Cookie\CookieJar;
use PhpOffice\PhpSpreadsheet\IOFactory;

require_once __DIR__ . '/ApiTestCase.php';

class ExportTest extends ApiTestCase
{

    private static ?Client $adminClient = null;

    private static function extractCsrf(\Psr\Http\Message\ResponseInterface $response): void
    {
        $headerToken = $response->getHeaderLine('X-CSRF-Token');
        if ($headerToken) {
            self::$csrfToken = $headerToken;
            return;
        }
        $body = (string) $response->getBody();
        $response->getBody()->rewind();
        $data = json_decode($body, true);
        if (isset($data['csrf_token'])) {
            self::$csrfToken = $data['csrf_token'];
        }
    }

    public static function setUpBeforeClass(): void
    {
        parent::setUpBeforeClass();

        $jar = new CookieJar();
        self::$adminClient = new Client([
            'base_uri' => self::$baseUrl,
            'cookies' => $jar,
            'http_errors' => false,
        ]);

        $response = self::$adminClient->post('/api/auth.php', [
            'json' => [
                'action' => 'login',
                'username' => 'test_admin',
                'password' => 'test1234',
            ],
        ]);
        $body = json_decode($response->getBody(), true);
        self::$csrfToken = $body['csrf_token'];

        // Create some movements so sheet 2 has data
        $response = self::$adminClient->post('/api/movimenti.php', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'tipo' => 'entrata',
                'data_movimento' => date('Y') . '-01-15',
                'righe' => [
                    ['variante_id' => 2, 'quantita' => 2],  // Maglia S +2
                ],
            ],
        ]);
        self::extractCsrf($response);

        $response = self::$adminClient->post('/api/movimenti.php', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'tipo' => 'uscita',
                'data_movimento' => date('Y') . '-01-20',
                'socio' => 'Export Test',
                'righe' => [
                    ['variante_id' => 2, 'quantita' => 1],  // Maglia S -1
                ],
            ],
        ]);
        self::extractCsrf($response);

        // Add stock to Articolo Senza Prezzo for X03
        $response = self::$adminClient->post('/api/movimenti.php', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'tipo' => 'entrata',
                'data_movimento' => date('Y') . '-01-10',
                'righe' => [
                    ['variante_id' => 9, 'quantita' => 3],  // Senza Prezzo S
                ],
            ],
        ]);
        self::extractCsrf($response);
    }

    private function downloadExcel(?int $anno = null): string
    {
        $url = '/api/export_magazzino.php';
        if ($anno) {
            $url .= "?anno=$anno";
        }
        $response = self::$adminClient->get($url);
        $this->assertEquals(200, $response->getStatusCode());

        $tmpFile = tempnam(sys_get_temp_dir(), 'export_') . '.xlsx';
        file_put_contents($tmpFile, $response->getBody()->getContents());
        return $tmpFile;
    }

    /**
     * X01: Download file Excel generato correttamente.
     */
    public function testX01DownloadExcel(): void
    {
        $response = self::$adminClient->get('/api/export_magazzino.php');
        $this->assertEquals(200, $response->getStatusCode());

        $contentType = $response->getHeaderLine('Content-Type');
        $this->assertStringContainsString(
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            $contentType
        );

        $disposition = $response->getHeaderLine('Content-Disposition');
        $this->assertStringContainsString('attachment', $disposition);
        $this->assertStringContainsString('.xlsx', $disposition);
    }

    /**
     * X02: Foglio 1 Magazzino contiene varianti attive con prezzi.
     */
    public function testX02FoglioMagazzino(): void
    {
        $file = $this->downloadExcel();
        $spreadsheet = IOFactory::load($file);
        $sheet = $spreadsheet->getSheetByName('Magazzino');
        $this->assertNotNull($sheet);

        // Check headers
        $this->assertEquals('Articolo', $sheet->getCell('A1')->getValue());
        $this->assertEquals('Giacenza', $sheet->getCell('F1')->getValue());
        $this->assertEquals('Valore', $sheet->getCell('I1')->getValue());

        // Check data rows exist (at least seed data)
        $this->assertNotEmpty($sheet->getCell('A2')->getValue());

        // Find a Maglia Test row
        $foundMaglia = false;
        for ($row = 2; $row <= $sheet->getHighestRow(); $row++) {
            if ($sheet->getCell("A{$row}")->getValue() === 'Maglia Test') {
                $foundMaglia = true;
                // Should have prezzo_acquisto and prezzo_vendita
                $this->assertNotNull($sheet->getCell("G{$row}")->getValue());
                $this->assertNotNull($sheet->getCell("H{$row}")->getValue());
                break;
            }
        }
        $this->assertTrue($foundMaglia, 'Maglia Test should appear in Magazzino sheet');

        unlink($file);
    }

    /**
     * X03: Foglio 1 cella Valore gialla se prezzo mancante.
     */
    public function testX03ValoreGialloSenzaPrezzo(): void
    {
        $file = $this->downloadExcel();
        $spreadsheet = IOFactory::load($file);
        $sheet = $spreadsheet->getSheetByName('Magazzino');

        $foundYellow = false;
        for ($row = 2; $row <= $sheet->getHighestRow(); $row++) {
            if ($sheet->getCell("A{$row}")->getValue() === 'Articolo Senza Prezzo') {
                $fill = $sheet->getStyle("I{$row}")->getFill();
                $color = $fill->getStartColor()->getRGB();
                if ($color === 'FFFF00') {
                    $foundYellow = true;
                }
            }
        }
        $this->assertTrue($foundYellow, 'Value cell should be yellow when price is missing');

        unlink($file);
    }

    /**
     * X04: Foglio 2 Movimenti contiene storico completo con righe.
     */
    public function testX04FoglioMovimenti(): void
    {
        $file = $this->downloadExcel(date('Y'));
        $spreadsheet = IOFactory::load($file);
        $sheet = $spreadsheet->getSheetByName('Movimenti ' . date('Y'));
        $this->assertNotNull($sheet, 'Sheet Movimenti should exist');

        // Check headers
        $this->assertEquals('ID Testata', $sheet->getCell('A1')->getValue());
        $this->assertEquals('Tipo', $sheet->getCell('C1')->getValue());
        $this->assertEquals('Quantità', $sheet->getCell('J1')->getValue());
        $this->assertEquals('Tassa sociale', $sheet->getCell('M1')->getValue());

        // Should have at least 3 rows of movements (from setUp)
        $rowCount = $sheet->getHighestRow() - 1;  // minus header
        $this->assertGreaterThanOrEqual(3, $rowCount,
            'Should have at least 3 movement rows');

        unlink($file);
    }

    /**
     * X05: Foglio 3 Catalogo include articoli disattivati.
     */
    public function testX05CatalogoIncludeDisattivati(): void
    {
        // Deactivate one article first
        $response = self::$adminClient->put('/api/articoli.php?id=2', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'attivo' => 0,
                'force' => true,
            ],
        ]);
        self::extractCsrf($response);

        $file = $this->downloadExcel();
        $spreadsheet = IOFactory::load($file);
        $sheet = $spreadsheet->getSheetByName('Catalogo');
        $this->assertNotNull($sheet);

        $foundDeactivated = false;
        $deactivatedHasGrey = false;
        for ($row = 2; $row <= $sheet->getHighestRow(); $row++) {
            if ($sheet->getCell("A{$row}")->getValue() === 'Guanti Test') {
                $foundDeactivated = true;
                $this->assertEquals('No', $sheet->getCell("I{$row}")->getValue());
                // Check grey background
                $fill = $sheet->getStyle("A{$row}")->getFill();
                $color = $fill->getStartColor()->getRGB();
                if ($color === 'D9D9D9') {
                    $deactivatedHasGrey = true;
                }
            }
        }
        $this->assertTrue($foundDeactivated, 'Deactivated Guanti Test should appear in Catalogo');
        $this->assertTrue($deactivatedHasGrey, 'Deactivated article should have grey background');

        // Reactivate
        $response = self::$adminClient->put('/api/articoli.php?id=2', [
            'json' => [
                'csrf_token' => self::$csrfToken,
                'attivo' => 1,
            ],
        ]);
        self::extractCsrf($response);

        unlink($file);
    }

    /**
     * X06: Riga totale corretta nel foglio Magazzino.
     */
    public function testX06RigaTotale(): void
    {
        $file = $this->downloadExcel();
        $spreadsheet = IOFactory::load($file);
        $sheet = $spreadsheet->getSheetByName('Magazzino');

        // Find TOTALE row
        $totaleRow = null;
        $calculatedTotal = 0;
        for ($row = 2; $row <= $sheet->getHighestRow(); $row++) {
            if ($sheet->getCell("A{$row}")->getValue() === 'TOTALE') {
                $totaleRow = $row;
            } else {
                $valore = $sheet->getCell("I{$row}")->getValue();
                if ($valore !== null) {
                    $calculatedTotal += (float)$valore;
                }
            }
        }

        $this->assertNotNull($totaleRow, 'TOTALE row should exist');
        $sheetTotal = (float)$sheet->getCell("I{$totaleRow}")->getValue();
        $this->assertEquals($calculatedTotal, $sheetTotal, 'Total should match sum of values');

        unlink($file);
    }
}
