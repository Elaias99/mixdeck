<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;

class ConversionSessionService
{
    private const SESSION_KEY = 'conversiones';

    /**
     * Agregar una conversión a la sesión actual.
     */
    public function agregar(array $conversion): array
    {
        $conversiones = $this->obtenerTodas();

        $conversiones[] = $conversion;

        session()->put(
            self::SESSION_KEY,
            $conversiones
        );

        return $conversion;
    }

    /**
     * Obtener todas las conversiones de la sesión.
     */
    public function obtenerTodas(): array
    {
        return session()->get(
            self::SESSION_KEY,
            []
        );
    }

    /**
     * Buscar una conversión por ID.
     */
    public function buscar(string $id): ?array
    {
        foreach ($this->obtenerTodas() as $conversion) {
            if (($conversion['id'] ?? null) === $id) {
                return $conversion;
            }
        }

        return null;
    }

    /**
     * Obtener una conversión y validar
     * que su archivo físico exista.
     */
    public function obtenerArchivo(string $id): ?array
    {
        $conversion = $this->buscar($id);

        if (!$conversion) {
            return null;
        }

        $path = $conversion['path'] ?? null;

        if (!$path) {
            return null;
        }

        if (!Storage::disk('local')->exists($path)) {
            return null;
        }

        return [
            ...$conversion,

            'absolute_path' => Storage::disk('local')
                ->path($path),

            'mime_type' => Storage::disk('local')
                ->mimeType($path) ?: 'application/octet-stream',

            'size' => Storage::disk('local')
                ->size($path),
        ];
    }

    /**
     * Comprobar si una conversión existe
     * dentro de la sesión actual.
     */
    public function existe(string $id): bool
    {
        return $this->buscar($id) !== null;
    }

    /**
     * Eliminar una conversión individual
     * y su archivo temporal.
     */
    public function eliminar(string $id): bool
    {
        $conversiones = $this->obtenerTodas();

        $conversion = $this->buscar($id);

        if (!$conversion) {
            return false;
        }

        if (!empty($conversion['path'])) {
            $directorio = dirname(
                $conversion['path']
            );

            Storage::disk('local')
                ->deleteDirectory($directorio);
        }

        $conversiones = collect($conversiones)
            ->reject(
                fn (array $item) =>
                    ($item['id'] ?? null) === $id
            )
            ->values()
            ->all();

        session()->put(
            self::SESSION_KEY,
            $conversiones
        );

        return true;
    }

    /**
     * Vaciar completamente las conversiones
     * y archivos de la sesión actual.
     */
    public function vaciar(): void
    {
        $conversiones = $this->obtenerTodas();

        foreach ($conversiones as $conversion) {
            if (empty($conversion['path'])) {
                continue;
            }

            $directorio = dirname(
                $conversion['path']
            );

            Storage::disk('local')
                ->deleteDirectory($directorio);
        }

        session()->forget(
            self::SESSION_KEY
        );
    }
}