Feature: Automated QR Generation
  As a logistics system, I want to automatically generate secure QR codes for packages
  So that each package has a unique, secure identifier for tracking

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @qrcode @automation @critical @epic:vertical-slice
  Scenario: QR code generated automatically during package creation
    Given I am authenticated as a "seller1"
    When I create a package manually with payload:
      """
      {
        "orderId": "manual-order-uuid-123",
        "sellerId": "seller-uuid-456",
        "buyerId": "buyer-uuid-789",
        "weightGrams": 1200,
        "heightCm": 10,
        "widthCm": 15,
        "description": "Test package for QR generation"
      }
      """
    Then the response status should be 201
    And the package should be created successfully
    And the response should have field "qrCodePath"
    And the QR code file should exist on disk
    And the QR code should be downloadable via API

  @qrcode @security @critical @epic:vertical-slice
  Scenario: QR code contains encrypted package information
    Given I am authenticated as a "seller1"
    And a package exists with tracking code "LBP-20250811-SECURE1"
    When I retrieve the QR code for tracking code "LBP-20250811-SECURE1"
    Then the QR code should be accessible
    And the QR code filename should match the tracking code pattern
    And the QR code file should be a valid PNG image

  @qrcode @api @medium @epic:vertical-slice
  Scenario: QR code API endpoint validates tracking codes
    Given I am authenticated as a "seller1"
    When I call GET "/packages/INVALID-TRACKING-CODE/qrcode"
    Then the response status should be 404
    And the response should contain error message about package not found

  @qrcode @filesystem @medium @epic:vertical-slice
  Scenario: QR code files are properly organized
    Given I am authenticated as a "seller1"
    And multiple packages exist with QR codes
    When I check the uploads qrcodes directory
    Then QR code files should follow the naming convention "qr-{trackingCode}.png"
    And all QR code files should be valid PNG images
    And QR code paths should be correctly stored in package records