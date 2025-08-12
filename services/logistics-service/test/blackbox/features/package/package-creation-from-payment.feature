Feature: Package Creation from Payment Confirmation
  As a logistics system, I want to automatically create packages when payments are confirmed
  So that the package tracking workflow can start immediately

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @package @payment @critical @epic:vertical-slice
  Scenario: Package created automatically when payment is confirmed
    Given I am authenticated as a "seller1" 
    And the QR code generation service is ready
    When a payment.confirmed event is received with payload:
    """
    {
      "orderId": "order-uuid-12345",
      "sellerId": "seller-uuid-67890", 
      "buyerId": "buyer-uuid-abcde",
      "weightGrams": 2500,
      "heightCm": 16,
      "widthCm": 25,
      "description": "Téléphone Samsung Galaxy avec accessoires"
    }
    """
    Then a package should be created automatically
    And the package should have a unique tracking code starting with "LBP-"
    And the package status should be "CREATED"
    And a QR code should be generated and saved for the package
    And the package should be retrievable via the API using the tracking code

  @package @api @critical @epic:vertical-slice  
  Scenario: Package accessible via REST API after payment confirmation
    Given I am authenticated as a "seller1"
    And a package was created from payment.confirmed with tracking code "LBP-20250811-TEST01"
    When I call GET "/packages/LBP-20250811-TEST01/tracking" 
    Then the response status should be 200
    And the response should have field "packageId"
    And the response should have field "trackingCode" with value "LBP-20250811-TEST01"
    And the response should have field "currentStatus" with value "CREATED"
    And the response should have field "events" as an array
    And the events array should contain at least 1 event
    And the first event should have "step" with value "package_created"

  @package @qrcode @critical @epic:vertical-slice
  Scenario: QR code downloadable after package creation from payment
    Given I am authenticated as a "seller1"
    And a package was created from payment.confirmed with tracking code "LBP-20250811-TEST02"
    When I call GET "/packages/LBP-20250811-TEST02/qrcode"
    Then the response status should be 200
    And the response should have content-type "image/png"
    And the response should include content-disposition header with filename