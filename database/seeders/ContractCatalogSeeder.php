<?php

namespace Database\Seeders;

use App\Models\Contract;
use Illuminate\Database\Seeder;
use Illuminate\Support\Arr;

class ContractCatalogSeeder extends Seeder
{
    public function run(): void
    {
        foreach (SeederData::databaseJson('contracts.json')['contracts'] as $contract) {
            Contract::withTrashed()->firstOrCreate(
                ['contract_number' => $contract['contract_number']],
                Arr::only($contract, (new Contract)->getFillable()),
            );
        }
    }
}
