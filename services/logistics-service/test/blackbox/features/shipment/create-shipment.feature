Feature: Create Shipment
  As a logistics manager, I want to create shipments so I can track deliveries

  Background:
    Given I ensure a "logistics_manager" is authenticated for testing

  @shipment @critical
  Scenario: Create shipment successfully
    Given I am authenticated as a "logistics_manager"
    When I create a shipment with payload:
    """
    {
      "orderId": "order_123",
      "trackingNumber": "LOG001",
      "carrier": "DHL"
    }
    """
    Then the response status should be 201
    And the response should have field "shipmentId"
    And the response should have field "trackingNumber"