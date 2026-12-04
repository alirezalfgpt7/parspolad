<?php

namespace App\Services;

use App\Models\ContactMessage;

class ContactMessageNotificationService
{
    public function __construct(
        private readonly NotificationEventDispatcher $events,
        private readonly InAppNotificationService $inAppNotifications,
    ) {}

    public function newSubmission(ContactMessage $message): void
    {
        $typeLabelFa = match ($message->type) {
            'rfq' => 'استعلام قیمت',
            'ticket' => 'تیکت',
            default => 'پیام تماس',
        };
        $typeLabelEn = match ($message->type) {
            'rfq' => 'RFQ',
            'ticket' => 'Ticket',
            default => 'Contact message',
        };

        $this->inAppNotifications->notifyUsersWithPermissions(
            eventKey: 'contact_request_received',
            permissions: ['messages.view', 'messages.manage'],
            titleFa: "{$typeLabelFa} جدید ثبت شد",
            titleEn: "New {$typeLabelEn} received",
            bodyFa: $this->summary($message),
            bodyEn: "{$message->name}: {$message->subject}",
        );

        $this->events->dispatch('contact_request_received', $this->context($message));
    }

    public function customerReplyReceived(ContactMessage $message, string $reply): void
    {
        $this->inAppNotifications->notifyUsersWithPermissions(
            eventKey: 'contact_reply_received',
            permissions: ['messages.view', 'messages.manage'],
            titleFa: 'پاسخ تازه برای درخواست پیگیری‌شونده',
            titleEn: 'New customer reply received',
            bodyFa: $this->summary($message),
            bodyEn: "{$message->name}: {$message->subject}",
        );

        $this->events->dispatch('contact_reply_received', [
            ...$this->context($message),
            'message' => $reply,
        ]);
    }

    private function summary(ContactMessage $message): string
    {
        $tracking = $message->tracking_number ? " · پیگیری: {$message->tracking_number}" : '';

        return "{$message->name} ({$message->phone}): {$message->subject}{$tracking}";
    }

    /**
     * @return array{name: string, email: string, phone: string, subject: string, message: string, type: string, tracking_number: string}
     */
    private function context(ContactMessage $message): array
    {
        return [
            'name' => $message->name,
            'email' => $message->email,
            'phone' => $message->phone,
            'subject' => $message->subject,
            'message' => $message->message,
            'type' => $message->type,
            'tracking_number' => (string) ($message->tracking_number ?? ''),
        ];
    }
}
