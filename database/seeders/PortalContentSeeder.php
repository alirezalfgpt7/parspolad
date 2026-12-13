<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class PortalContentSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            PortalThemeSeeder::class,
            PortalSettingsSeeder::class,
            PortalMenuSeeder::class,
            PortalSliderSeeder::class,
            ProjectCatalogSeeder::class,
            ContractCatalogSeeder::class,
            ProductSourceSeeder::class,
            SourceArticleSeeder::class,
            CertificatesSeeder::class,
            PortalServiceSeeder::class,
            PortalPartnerSeeder::class,
            PortalBannerSeeder::class,
            PortalArticleSeeder::class,
            PortalFaqSeeder::class,
            PortalPageSeeder::class,
            PortalNotificationTemplateSeeder::class,
            PortalMediaSeeder::class,
            OrganizationChartSeeder::class,
        ]);
    }
}
