<?php

namespace App\Policies;

use App\Models\User;
use App\Support\AdminContentRegistry;

/**
 * Unified authorization policy for dynamic admin CMS content resources.
 */
class AdminContentPolicy
{
    public function viewAny(User $user, string $resource): bool
    {
        return $this->allows($user, $resource);
    }

    public function view(User $user, string $resource): bool
    {
        return $this->allows($user, $resource);
    }

    public function create(User $user, string $resource): bool
    {
        return $this->allows($user, $resource);
    }

    public function update(User $user, string $resource): bool
    {
        return $this->allows($user, $resource);
    }

    public function delete(User $user, string $resource): bool
    {
        return $this->allows($user, $resource);
    }

    /**
     * Resolve required permission for the resource.
     * Organization resources accept dedicated `organization.manage` as well as `pages.manage`
     * so existing content-editor roles continue working without privilege loss.
     */
    private function allows(User $user, string $resource): bool
    {
        $primaryPermission = AdminContentRegistry::permission($resource);

        if (in_array($resource, ['departments', 'team'], true)) {
            return $user->can('organization.manage') || $user->can($primaryPermission);
        }

        return $user->can($primaryPermission);
    }
}
