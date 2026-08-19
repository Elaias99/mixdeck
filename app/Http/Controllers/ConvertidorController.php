<?php

namespace App\Http\Controllers;

use App\Http\Requests\ConvertirRequest;
use App\Services\CobaltService;
use App\Services\ConversionSessionService;
use App\Services\YtDlpDownloadService;
use RuntimeException;
use Throwable;
use Illuminate\Support\Facades\Storage;

class ConvertidorController extends Controller
{
    public function __construct(
        protected CobaltService $cobalt,
        protected YtDlpDownloadService $ytDlp,
        protected ConversionSessionService $conversiones,
    ) {
    }


    /**
     * Preparar una pista para MixDeck.
     */
    public function convertir(
        ConvertirRequest $request
    ) {
        $datos =
            $request->validated();

        try {
            /*
            |--------------------------------------------------------------------------
            | YouTube
            |--------------------------------------------------------------------------
            |
            | Para YouTube descargamos directamente mediante yt-dlp.
            | No usamos el túnel de Cobalt.
            |
            */

            if (
                $this->esYoutube(
                    $datos['url']
                )
            ) {
                $conversion =
                    $this->ytDlp
                        ->descargarAudio(
                            $datos['url']
                        );
            } else {
                /*
                |--------------------------------------------------------------------------
                | Otras plataformas
                |--------------------------------------------------------------------------
                |
                | Cobalt queda disponible como alternativa.
                |
                */

                $resultado =
                    $this->cobalt
                        ->convertir(
                            $datos['url'],
                            $datos['formato']
                        );

                $conversion =
                    $this->cobalt
                        ->guardarTemporal(
                            $resultado
                        );
            }


            $conversion['source_url'] =
                $datos['url'];

            $conversion['requested_format'] =
                $datos['formato'];


            $this->conversiones
                ->agregar(
                    $conversion
                );


            return response()
                ->json([
                    'success' => true,
                    'data' => $conversion,
                ]);

        } catch (RuntimeException $exception) {
            return response()
                ->json([
                    'success' => false,
                    'message' => $exception->getMessage(),
                ], 502);

        } catch (Throwable $exception) {
            report(
                $exception
            );

            return response()
                ->json([
                    'success' => false,
                    'message' => 'Ocurrió un error inesperado al preparar la pista.',
                ], 500);
        }
    }


    /**
     * Obtener las pistas temporales de esta sesión.
     */
    public function session()
    {
        return response()
            ->json([
                'success' => true,
                'data' =>
                    $this->conversiones
                        ->obtenerTodas(),
            ]);
    }


    /**
     * Entregar una pista temporal al navegador.
     */
    public function reproducir(
        string $id
    ) {
        $conversion =
            $this->conversiones
                ->buscar(
                    $id
                );

        if (!$conversion) {
            return response()
                ->json([
                    'success' => false,
                    'message' => 'La pista temporal no existe.',
                ], 404);
        }

        $rutaRelativa =
            $conversion['path']
            ?? null;

        if (
            !is_string($rutaRelativa)
            ||
            $rutaRelativa === ''
            ||
            !Storage::disk('local')
                ->exists($rutaRelativa)
        ) {
            return response()
                ->json([
                    'success' => false,
                    'message' => 'El archivo temporal ya no está disponible.',
                ], 404);
        }

        $archivo =
            Storage::disk('local')
                ->path(
                    $rutaRelativa
                );

        clearstatcache(
            true,
            $archivo
        );

        $size =
            filesize(
                $archivo
            );

        if (
            $size === false
            ||
            $size <= 0
        ) {
            return response()
                ->json([
                    'success' => false,
                    'message' => 'El archivo temporal está vacío.',
                ], 422);
        }

        return response()
            ->file(
                $archivo,
                [
                    'Cache-Control' =>
                        'no-store, no-cache, must-revalidate',
                ]
            );
    }






    /**
     * Descargar manualmente una pista temporal.
     */
    /**
     * Descargar manualmente una pista temporal.
     */
    public function descargar(
        string $id
    ) {
        $conversion =
            $this->conversiones
                ->buscar(
                    $id
                );

        if (!$conversion) {
            abort(404);
        }

        $rutaRelativa =
            $conversion['path']
            ?? null;

        if (
            !is_string($rutaRelativa)
            ||
            $rutaRelativa === ''
            ||
            !Storage::disk('local')
                ->exists($rutaRelativa)
        ) {
            abort(404);
        }

        $archivo =
            Storage::disk('local')
                ->path(
                    $rutaRelativa
                );

        return response()
            ->download(
                $archivo,
                $conversion['filename']
                    ?? basename($archivo)
            );
    }


    /**
     * Eliminar una pista temporal.
     */
    public function eliminar(
        string $id
    ) {
        if (
            !$this->conversiones
                ->existe(
                    $id
                )
        ) {
            return response()
                ->json([
                    'success' => false,
                    'message' => 'La pista temporal no existe.',
                ], 404);
        }


        $this->conversiones
            ->eliminar(
                $id
            );


        return response()
            ->json([
                'success' => true,
            ]);
    }


    /**
     * Vaciar toda la sesión temporal.
     */
    public function vaciar()
    {
        $this->conversiones
            ->vaciar();


        return response()
            ->json([
                'success' => true,
            ]);
    }


    /**
     * Comprobar si una URL corresponde a YouTube.
     */
    private function esYoutube(
        string $url
    ): bool {
        $host =
            strtolower(
                parse_url(
                    $url,
                    PHP_URL_HOST
                ) ?? ''
            );


        $host =
            preg_replace(
                '/^www\./',
                '',
                $host
            );


        return in_array(
            $host,
            [
                'youtube.com',
                'm.youtube.com',
                'music.youtube.com',
                'youtu.be',
            ],
            true
        );
    }
}