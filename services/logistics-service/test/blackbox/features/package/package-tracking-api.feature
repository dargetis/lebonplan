Feature: Package Tracking API
  As a user, I want to track my packages through REST API endpoints
  So that I can monitor the delivery progress in real-time

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @tracking @api @critical @epic:vertical-slice
  Scenario: Track package with valid tracking code
    Given I am authenticated as a "seller1"
    And a package exists with tracking code "LBP-20250811-TRACK1" and status "IN_TRANSIT"
    When I call GET "/packages/LBP-20250811-TRACK1/tracking"
    Then the response status should be 200
    And the response should have field "trackingCode" with value "LBP-20250811-TRACK1"
    And the response should have field "currentStatus" with value "IN_TRANSIT"
    And the response should have field "events" as an array
    And the response should have field "lastUpdate" as a date

  @tracking @api @medium @epic:vertical-slice
  Scenario: Track package with invalid tracking code
    Given I am authenticated as a "seller1"
    When I call GET "/packages/INVALID-CODE-999/tracking"  
    Then the response status should be 404
    And the response should contain error message about package not found

  @tracking @status-update @critical @epic:vertical-slice
  Scenario: Update package status via API
    Given I am authenticated as a "seller1"
    And a package exists with ID "pkg-uuid-123" and status "CREATED"
    When I call PUT "/packages/pkg-uuid-123/status" with payload:
    """
    {
      "status": "DEPOSITED",
      "scannerId": "transporter-uuid-456",
      "scannerRole": "TRANSPORTER",
      "location": "Point Relais Douala Akwa"
    }
    """
    Then the response status should be 200
    And the response should have field "status" with value "DEPOSITED"
    And the package tracking should show the new status
    And a tracking event should be recorded with the scanner information

  @tracking @status-validation @medium @epic:vertical-slice
  Scenario: Reject invalid status updates
    Given I am authenticated as a "seller1"  
    And a package exists with ID "pkg-uuid-456"
    When I call PUT "/packages/pkg-uuid-456/status" with payload:
    """
    {
      "status": "INVALID_STATUS",
      "scannerId": "scanner-uuid-789",
      "scannerRole": "SELLER"
    }
    """
    Then the response status should be 400
    And the response should contain validation error about invalid status

  @package @creation @api @critical @epic:vertical-slice
  Scenario: Create package manually via API
    Given I am authenticated as a "seller1"
    When I call POST "/packages" with payload:
    """
    {
      "orderId": "api-order-uuid-999",
      "sellerId": "seller-uuid-888", 
      "buyerId": "buyer-uuid-777",
      "weightGrams": 3500,
      "heightCm": 20,
      "widthCm": 30,
      "description": "Manual package via API"
    }
    """
    Then the response status should be 201
    And the response should have field "id"
    And the response should have field "code" starting with "LBP-"
    And the response should have field "status" with value "CREATED"
    And the response should have field "qrCodePath"
    And the package should be trackable immediately via the tracking code

  @tracking @events @medium @epic:vertical-slice
  Scenario: Tracking events show complete package journey
    Given I am authenticated as a "seller1"
    And a package exists with tracking code "LBP-20250811-JOURNEY1"
    And the package has been updated through multiple statuses
    When I call GET "/packages/LBP-20250811-JOURNEY1/tracking"
    Then the response status should be 200
    And the events array should be ordered by timestamp desc
    And each event should have "step", "status", "timestamp" fields
    And events should show the complete status progression
    And the most recent event should match the current package status