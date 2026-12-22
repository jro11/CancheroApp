package com.courtbooking.notification.internal;

public enum OutboxStatus {
    PENDING,
    SENT,
    DEAD,
    DISCARDED
}
