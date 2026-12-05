<?php

use App\Services\SpaShellRenderer;
use Illuminate\Foundation\Vite;

it('renders share metadata into the initial frontend HTML', function (): void {
    $shell = '<html><head><!-- SEO_HEAD_START --><title>Old title</title><!-- SEO_HEAD_END --></head><body></body></html>';
    $metadata = [
        'title' => 'Wellhead & Liner Hanger',
        'description' => 'Product summary',
        'robots' => 'index,follow',
        'canonical' => 'https://example.test/products/liner-hanger',
        'open_graph_type' => 'product',
        'brand' => 'Pars Poolad',
        'brand_logo' => 'https://example.test/logo.png',
        'brand_name_en' => 'Pars Poolad Aghaee Co.',
        'organization_description' => 'Engineering oilfield equipment.',
        'organization_address' => 'Ahvaz Industrial Zone',
        'organization_phone' => '+98-61-32907005',
        'organization_email' => 'info@example.test',
        'organization_same_as' => ['https://linkedin.com/company/example'],
        'keywords' => '',
        'image' => 'https://example.test/liner-hanger.webp',
        'schema' => [
            '@type' => 'Product',
            'name' => 'Liner Hanger',
        ],
    ];

    $html = app(SpaShellRenderer::class)->render($shell, $metadata);

    expect($html)
        ->toContain('<title>Wellhead &amp; Liner Hanger</title>')
        ->toContain('property="og:type" content="product"')
        ->toContain('property="og:image" content="https://example.test/liner-hanger.webp"')
        ->toContain('rel="canonical" href="https://example.test/products/liner-hanger"')
        ->toContain('"@type":"Product"')
        ->toContain('"foundingDate":"1969"')
        ->toContain('"telephone":"+98-61-32907005"')
        ->toContain('"email":"info@example.test"')
        ->toContain('"sameAs":["https://linkedin.com/company/example"]')
        ->not->toContain('Old title');
});

it('renders the SPA shell with Laravel Vite assets', function (): void {
    $hotFile = tempnam(sys_get_temp_dir(), 'vite-hot-');
    if ($hotFile === false) {
        throw new RuntimeException('Unable to create a temporary Vite hot file.');
    }

    $vite = app(Vite::class);
    $vite->useHotFile($hotFile);
    file_put_contents($hotFile, 'http://localhost:5173');

    try {
        $html = view('spa')->render();

        expect($html)
            ->toContain('<div id="root"></div>')
            ->toContain('href="/build/manifest.webmanifest"')
            ->toContain('window.__vite_plugin_react_preamble_installed__ = true')
            ->toContain('src="http://localhost:5173/resources/js/main.tsx"')
            ->toContain('<!-- SEO_HEAD_START -->');

        $this->get('/org-team')
            ->assertOk()
            ->assertSee('<div id="root"></div>', false);
    } finally {
        unlink($hotFile);
        $vite->useHotFile(public_path('hot'));
    }
});

it('redirects the legacy /home URL to the homepage route', function (): void {
    $this->get('/home')->assertRedirect('/');
});
