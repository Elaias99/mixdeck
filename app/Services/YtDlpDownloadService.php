<?php

namespace App\Services;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\Process\Exception\ProcessTimedOutException;
use Symfony\Component\Process\Process;

class YtDlpDownloadService
{
    protected string $binary;

    protected string $tempDirectory;


    public function __construct()
    {
        $this->binary =
            config('services.ytdlp.binary');

        $this->tempDirectory =
            storage_path('app/ytdlp-temp');
    }


    /**
     * Descargar audio directamente con yt-dlp.
     *
     * No convierte a MP3 mediante ffmpeg.
     * Preferimos M4A porque el navegador puede
     * reproducirlo directamente.
     */
    public function descargarAudio(string $url): array
    {
        $url = trim($url);

        if ($url === '') {
            throw new RuntimeException(
                'No se recibió una URL válida.'
            );
        }


        $this->prepararDirectorioTemporal();


        $sessionId =
            session()->getId();


        $id =
            (string) Str::uuid();


        $directorio =
            'conversions/'
            . $sessionId
            . '/'
            . $id;


        Storage::disk('local')
            ->makeDirectory(
                $directorio
            );


        $directorioAbsoluto =
            Storage::disk('local')
                ->path(
                    $directorio
                );


        /*
         * Directorio único por descarga.
         *
         * Después del proceso simplemente buscamos
         * el archivo generado aquí. Esto resulta más
         * robusto que depender del nombre impreso
         * por yt-dlp.
         */
        $plantilla =
            $directorioAbsoluto
            . DIRECTORY_SEPARATOR
            . '%(title).100s [%(id)s].%(ext)s';


        $systemRoot =
            getenv('SystemRoot')
            ?: getenv('SYSTEMROOT')
            ?: 'C:\\Windows';


        $process =
            new Process(
                [
                    $this->binary,

                    '--ignore-config',

                    '--no-playlist',

                    '--no-warnings',

                    '--no-progress',

                    '--windows-filenames',

                    /*
                     * Primero intentamos obtener audio M4A.
                     *
                     * Si no existe, dejamos que yt-dlp
                     * seleccione el mejor audio disponible.
                     */
                    '--format',
                    'bestaudio[ext=m4a]/bestaudio[ext=webm]/bestaudio',

                    '--output',
                    $plantilla,

                    '--socket-timeout',
                    '20',

                    '--retries',
                    '5',

                    '--fragment-retries',
                    '5',

                    '--extractor-retries',
                    '5',

                    $url,
                ],

                base_path(),

                [
                    'TEMP' =>
                        $this->tempDirectory,

                    'TMP' =>
                        $this->tempDirectory,

                    'TMPDIR' =>
                        $this->tempDirectory,

                    'SystemRoot' =>
                        $systemRoot,

                    'WINDIR' =>
                        $systemRoot,
                ]
            );


        $process->setTimeout(300);


        try {
            $process->run();

        } catch (ProcessTimedOutException $exception) {
            $this->eliminarDirectorio(
                $directorio
            );

            throw new RuntimeException(
                'La descarga tardó demasiado tiempo.',
                previous: $exception
            );
        }


        if (!$process->isSuccessful()) {
            $error =
                trim(
                    $process->getErrorOutput()
                );

            if ($error === '') {
                $error =
                    trim(
                        $process->getOutput()
                    );
            }


            $this->eliminarDirectorio(
                $directorio
            );


            throw new RuntimeException(
                $this->mensajeError(
                    $error
                )
            );
        }


        /*
        |--------------------------------------------------------------------------
        | Buscar archivo generado
        |--------------------------------------------------------------------------
        */

        clearstatcache();


        if (
            !is_dir(
                $directorioAbsoluto
            )
        ) {
            $this->eliminarDirectorio(
                $directorio
            );

            throw new RuntimeException(
                'yt-dlp no generó el directorio de salida.'
            );
        }


        $archivos =
            collect(
                File::files(
                    $directorioAbsoluto
                )
            )
            ->filter(
                function ($archivo) {
                    $extension =
                        strtolower(
                            $archivo->getExtension()
                        );

                    return in_array(
                        $extension,
                        [
                            'm4a',
                            'mp3',
                            'webm',
                            'opus',
                            'ogg',
                            'aac',
                        ],
                        true
                    );
                }
            )
            ->filter(
                fn ($archivo) =>
                    $archivo->getSize() > 0
            )
            ->sortByDesc(
                fn ($archivo) =>
                    $archivo->getSize()
            )
            ->values();


        $archivo =
            $archivos->first();


        if (!$archivo) {
            $this->eliminarDirectorio(
                $directorio
            );

            throw new RuntimeException(
                'yt-dlp terminó la descarga, pero no generó un archivo de audio válido.'
            );
        }


        $filename =
            $archivo->getFilename();


        $extension =
            strtolower(
                $archivo->getExtension()
            );


        $size =
            $archivo->getSize();


        if ($size <= 0) {
            $this->eliminarDirectorio(
                $directorio
            );

            throw new RuntimeException(
                'yt-dlp generó un archivo vacío.'
            );
        }


        $rutaRelativa =
            $directorio
            . '/'
            . $filename;


        return [
            'id' =>
                $id,

            'session_id' =>
                $sessionId,

            'filename' =>
                $filename,

            'format' =>
                $extension,

            'path' =>
                $rutaRelativa,

            'size' =>
                $size,

            'created_at' =>
                now()
                    ->toIso8601String(),
        ];
    }


    private function prepararDirectorioTemporal(): void
    {
        File::ensureDirectoryExists(
            $this->tempDirectory
        );


        if (
            !is_dir(
                $this->tempDirectory
            )
        ) {
            throw new RuntimeException(
                'No fue posible crear el directorio temporal de yt-dlp.'
            );
        }


        if (
            !is_writable(
                $this->tempDirectory
            )
        ) {
            throw new RuntimeException(
                'El directorio temporal de yt-dlp no tiene permisos de escritura.'
            );
        }
    }


    private function eliminarDirectorio(
        string $directorio
    ): void {
        Storage::disk('local')
            ->deleteDirectory(
                $directorio
            );
    }


    private function mensajeError(
        string $error
    ): string {
        if ($error === '') {
            return
                'yt-dlp no pudo descargar esta pista.';
        }


        /*
         * Evitamos mandar cientos de líneas
         * al frontend.
         */
        $lineas =
            preg_split(
                '/\r\n|\r|\n/',
                $error
            );


        $lineas =
            array_values(
                array_filter(
                    $lineas
                )
            );


        $ultimas =
            array_slice(
                $lineas,
                -4
            );


        return
            'yt-dlp no pudo descargar esta pista: '
            . implode(
                ' ',
                $ultimas
            );
    }
}