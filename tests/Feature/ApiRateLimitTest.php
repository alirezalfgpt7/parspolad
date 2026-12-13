<?php

it('rate limits the expensive public search endpoint', function (): void {
    for ($request = 0; $request < 30; $request++) {
        $this->getJson('/api/v1/search?q=')->assertOk();
    }

    $this->getJson('/api/v1/search?q=')->assertTooManyRequests();
});
