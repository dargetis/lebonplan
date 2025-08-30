@webhook
Feature: Webhook Capture
  As a payment service
  I want to capture webhooks from Y-Note providers
  So that I can process payment updates reliably

  Background:
    Given the service is running and database is available

  @webhook-ynote-mtn
  Scenario: Capture Y-Note MTN webhook successfully
    When I send a Y-Note MTN webhook with payment data
      """
      {
        "event_type": "payment_completed",
        "payment_id": "PAY_12345",
        "transaction_id": "TXN_67890",
        "amount": 5000,
        "currency": "XAF",
        "status": "completed",
        "timestamp": "2024-01-15T10:30:00Z"
      }
      """
    And the webhook has valid signature
    Then the webhook should be captured successfully
    And the webhook should be stored in database
    And the webhook should be marked as valid

  @webhook-ynote-orange
  Scenario: Capture Y-Note Orange Cashout webhook successfully
    When I send a Y-Note Orange Cashout webhook with payment data
      """
      {
        "event_type": "cashout_completed",
        "payment_id": "CASHOUT_12345",
        "transaction_id": "TXN_67890",
        "amount": 10000,
        "currency": "XAF",
        "status": "completed",
        "timestamp": "2024-01-15T10:30:00Z"
      }
      """
    And the webhook has valid signature
    Then the webhook should be captured successfully
    And the webhook should be stored in database
    And the webhook should be marked as valid

  @webhook-invalid-signature
  Scenario: Handle webhook with invalid signature
    When I send a Y-Note MTN webhook with payment data
      """
      {
        "event_type": "payment_completed",
        "payment_id": "PAY_12345",
        "amount": 5000
      }
      """
    And the webhook has invalid signature
    Then the webhook should be captured successfully
    But the webhook should be marked as invalid

  @webhook-no-signature
  Scenario: Handle webhook without signature
    When I send a Y-Note MTN webhook with payment data
      """
      {
        "event_type": "payment_completed",
        "payment_id": "PAY_12345",
        "amount": 5000
      }
      """
    And the webhook has no signature
    Then the webhook should be captured successfully
    But the webhook should be marked as invalid

  @webhook-generic
  Scenario: Capture generic webhook
    When I send a generic webhook to provider "test-provider" with data
      """
      {
        "event_type": "test_event",
        "data": "test_data"
      }
      """
    Then the webhook should be captured successfully
    And the webhook should be stored with provider "test-provider"