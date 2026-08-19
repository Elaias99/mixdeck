<?php

namespace App\Http\Controllers;

use App\Http\Requests\ConvertirRequest;
use App\Services\CobaltService;
use App\Services\ConversionSessionService;

class ConvertidorController extends Controller
{
    public function __construct(
        protected CobaltService $cobaltService,
        protected ConversionSessionService $conversionSessionService
    ) {
    }

    /**
     * Mostrar la vista principal del convertidor.
     */
    public function index()
    {
        return view('convertidor.index');
    }

    /**
     * Convertir una URL y registrar el archivo
     * temporalmente en la sesión actual.
     */
    public function convertir(ConvertirRequest $request)
    {
        $datos = $request->validated();

        $resultado = $this->cobaltService->convertir(
            url: $datos['url'],
            formato: $datos['formato']
        );

        $guardado = $this->cobaltService->guardarTemporal(
            $resultado
        );

        $guardado['source_url'] = $datos['url'];
        $guardado['requested_format'] = $datos['formato'];

        $conversion = $this->conversionSessionService
            ->agregar($guardado);

        return response()->json([
            'success' => true,
            'data' => $conversion,
        ]);
    }

    /**
     * Obtener todas las conversiones
     * pertenecientes a la sesión actual.
     */
    public function session()
    {
        return response()->json([
            'success' => true,
            'data' => $this->conversionSessionService
                ->obtenerTodas(),
        ]);
    }

    /**
     * Reproducir o visualizar un archivo
     * directamente desde el navegador.
     */
    public function reproducir(string $id)
    {
        $archivo = $this->conversionSessionService
            ->obtenerArchivo($id);

        if (!$archivo) {
            return response()->json([
                'success' => false,
                'message' => 'El archivo no existe o ya no está disponible.',
            ], 404);
        }

        return response()->file(
            $archivo['absolute_path'],
            [
                'Content-Type' => $archivo['mime_type'],
                'Cache-Control' => 'no-store, no-cache, must-revalidate',
            ]
        );
    }

    /**
     * Descargar un archivo perteneciente
     * a la sesión actual.
     */
    public function descargar(string $id)
    {
        $archivo = $this->conversionSessionService
            ->obtenerArchivo($id);

        if (!$archivo) {
            return response()->json([
                'success' => false,
                'message' => 'El archivo no existe o ya no está disponible.',
            ], 404);
        }

        return response()->download(
            $archivo['absolute_path'],
            $archivo['filename'],
            [
                'Content-Type' => $archivo['mime_type'],
            ]
        );
    }

    /**
     * Eliminar una conversión individual
     * y su archivo temporal.
     */
    public function eliminar(string $id)
    {
        $eliminado = $this->conversionSessionService
            ->eliminar($id);

        if (!$eliminado) {
            return response()->json([
                'success' => false,
                'message' => 'La conversión no existe.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Conversión eliminada correctamente.',
        ]);
    }

    /**
     * Vaciar completamente la sesión actual.
     */
    public function vaciar()
    {
        $this->conversionSessionService->vaciar();

        return response()->json([
            'success' => true,
            'message' => 'La sesión fue vaciada correctamente.',
        ]);
    }
}