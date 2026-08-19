<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class CobaltService
{
    /**
     * URL de nuestra instancia local de Cobalt.
     */
    protected string $baseUrl;


    public function __construct()
    {
        $this->baseUrl = rtrim(
            config('services.cobalt.url'),
            '/'
        );
    }


    /**
     * Solicitar a Cobalt que procese una URL.
     */
    public function convertir(
        string $url,
        string $formato
    ): array {
        $payload = $this->crearPayload(
            url: $url,
            formato: $formato
        );

        try {
            $response = Http::acceptJson()
                ->asJson()
                ->timeout(60)
                ->post(
                    $this->baseUrl . '/',
                    $payload
                );

        } catch (ConnectionException $exception) {
            throw new RuntimeException(
                'No fue posible conectar con el servidor de Cobalt.',
                previous: $exception
            );
        }


        if ($response->failed()) {
            throw new RuntimeException(
                'Cobalt respondió con un error HTTP: '
                . $response->status()
            );
        }


        $resultado = $response->json();

        if (!is_array($resultado)) {
            throw new RuntimeException(
                'Cobalt entregó una respuesta inválida.'
            );
        }


        if (($resultado['status'] ?? null) === 'error') {
            $codigo =
                $resultado['error']['code']
                ?? 'error_desconocido';

            throw new RuntimeException(
                'Cobalt no pudo procesar el contenido: '
                . $codigo
            );
        }


        return $resultado;
    }


    /**
     * Descargar a disco el archivo temporal generado por Cobalt.
     */
    public function guardarTemporal(
        array $resultado
    ): array {
        $url =
            $resultado['url']
            ?? null;

        $filename =
            $resultado['filename']
            ?? null;


        if (
            !is_string($url)
            ||
            trim($url) === ''
            ||
            !is_string($filename)
            ||
            trim($filename) === ''
        ) {
            throw new RuntimeException(
                'Cobalt no entregó una URL o nombre de archivo válido.'
            );
        }


        $filename =
            basename(
                $filename
            );


        $id =
            (string) Str::uuid();


        $sessionId =
            session()->getId();


        $directorio =
            'conversions/'
            . $sessionId
            . '/'
            . $id;


        $rutaRelativa =
            $directorio
            . '/'
            . $filename;


        Storage::disk('local')
            ->makeDirectory(
                $directorio
            );


        $rutaAbsoluta =
            Storage::disk('local')
                ->path(
                    $rutaRelativa
                );


        try {
            $response = Http::timeout(300)
                ->connectTimeout(15)
                ->withOptions([
                    'allow_redirects' => true,
                ])
                ->sink(
                    $rutaAbsoluta
                )
                ->get(
                    $url
                );

        } catch (ConnectionException $exception) {
            Storage::disk('local')
                ->deleteDirectory(
                    $directorio
                );

            throw new RuntimeException(
                'No fue posible descargar el archivo generado por Cobalt.',
                previous: $exception
            );
        }


        if ($response->failed()) {
            Storage::disk('local')
                ->deleteDirectory(
                    $directorio
                );

            throw new RuntimeException(
                'No fue posible guardar el archivo generado. HTTP: '
                . $response->status()
            );
        }


        /*
        |--------------------------------------------------------------------------
        | Verificación física
        |--------------------------------------------------------------------------
        |
        | Cobalt puede devolver HTTP 200 y aun así terminar entregando
        | un túnel sin contenido.
        |
        | En ese caso NO debemos registrar la conversión en sesión.
        |
        */

        clearstatcache(
            true,
            $rutaAbsoluta
        );


        if (
            !file_exists(
                $rutaAbsoluta
            )
        ) {
            Storage::disk('local')
                ->deleteDirectory(
                    $directorio
                );

            throw new RuntimeException(
                'Cobalt no generó el archivo esperado.'
            );
        }


        $size =
            filesize(
                $rutaAbsoluta
            );


        if (
            $size === false
            ||
            $size <= 0
        ) {
            Storage::disk('local')
                ->deleteDirectory(
                    $directorio
                );

            throw new RuntimeException(
                'Cobalt entregó un archivo vacío. '
                . 'La fuente no pudo ser descargada correctamente.'
            );
        }


        return [
            'id' =>
                $id,

            'session_id' =>
                $sessionId,

            'filename' =>
                $filename,

            'format' =>
                strtolower(
                    pathinfo(
                        $filename,
                        PATHINFO_EXTENSION
                    )
                ),

            'path' =>
                $rutaRelativa,

            'size' =>
                $size,

            'created_at' =>
                now()
                    ->toIso8601String(),
        ];
    }


    /**
     * Consultar estado de Cobalt.
     */
    public function estado(): array
    {
        try {
            $response = Http::acceptJson()
                ->timeout(10)
                ->get(
                    $this->baseUrl
                );

        } catch (ConnectionException $exception) {
            throw new RuntimeException(
                'No fue posible conectar con Cobalt.',
                previous: $exception
            );
        }


        if ($response->failed()) {
            throw new RuntimeException(
                'Cobalt respondió con un error HTTP: '
                . $response->status()
            );
        }


        $resultado =
            $response->json();


        if (!is_array($resultado)) {
            throw new RuntimeException(
                'Cobalt entregó una respuesta inválida.'
            );
        }


        return $resultado;
    }


    /**
     * Construir payload según formato.
     */
    private function crearPayload(
        string $url,
        string $formato
    ): array {
        if ($formato === 'mp3') {
            return [
                'url' =>
                    $url,

                'downloadMode' =>
                    'audio',

                'audioFormat' =>
                    'mp3',

                'audioBitrate' =>
                    '320',

                'filenameStyle' =>
                    'pretty',
            ];
        }


        return [
            'url' =>
                $url,

            'downloadMode' =>
                'auto',

            'videoQuality' =>
                '1080',

            'filenameStyle' =>
                'pretty',
        ];
    }
}