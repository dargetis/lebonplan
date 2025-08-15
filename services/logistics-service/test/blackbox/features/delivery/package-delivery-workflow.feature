Feature: Package Delivery Multi-Actor Workflow
  As a logistics platform, I want to enable seamless package delivery between seller, transporter, relay point, and buyer
  So that packages can be tracked and transferred securely through the entire delivery chain

  Background:
    Given I ensure a "seller1" is authenticated for testing
    And relay point test data is seeded
    And a relay point is available for testing

  @delivery @workflow @critical @epic:end-to-end
  Scenario: Complete package delivery workflow from seller to buyer
    Given I am authenticated as a "seller1"
    And a package exists with tracking code "LBP-20250812-E2E001" and status "CREATED"
    
    # Seller first initiates delivery to create initial step
    When I initiate delivery for the package with relay point
    Then the response status should be 201
    And the response should have field "success" with value "true"
    And the response should have field "message" containing "initiée"
    And the response should have field "initialStep"
    
    # Seller deposits package at relay point, then relay point representative scans to activate step
    When I scan the package QR code as a "relay_point_representative1" at location "Point Relais République"
    Then the response status should be 201
    And the response should have field "success" with value "true"
    And the response should have field "message" containing "Étape"
    And the package status should progress to next delivery step
    
    # Buyer picks up package from relay point  
    When I am authenticated as a "buyer1"
    And I scan the package QR code as a "buyer1" at location "Point Relais République"
    Then the response status should be 201
    And the response should have field "success" with value "true"
    And the response should have field "message" containing "Package livré"
    And the package should be marked as delivered

  @delivery @tracking @medium @epic:end-to-end
  Scenario: Real-time package tracking during delivery workflow
    Given I am authenticated as a "buyer1"
    And a package exists with tracking code "LBP-20250812-TRK001" currently at "depot_initial"
    
    When I call GET "/packages/LBP-20250812-TRK001/tracking"
    Then the response status should be 200
    And the response should have field "trackingCode" with value "LBP-20250812-TRK001"
    And the response should have field "currentStatus"
    And the response should have field "deliveryProgress"
    And the response should have field "estimatedDelivery"
    And the delivery progress should show current step information
    And the tracking events should be in chronological order

  @delivery @multi-actor @medium @epic:end-to-end
  Scenario: Transporter integration in delivery workflow
    Given I am authenticated as a "transporter1"
    And a package exists with tracking code "LBP-20250812-TRP001" ready for pickup
    And the package has an intermediate transporter step assigned
    
    When I scan the package QR code as a "transporter1" at location "Entrepôt Central"
    Then the response status should be 200
    And the response should have field "success" with value "true"
    And the current step should show transporter handling
    And the next step should indicate relay point delivery
    
    When I scan the package QR code as a "transporter1" at location "Point Relais Destination"
    Then the response status should be 200
    And the package should progress to relay point step
    And the tracking should show transporter delivery completed

  @delivery @security @medium @epic:security
  Scenario: QR code security and access control during delivery
    Given I am authenticated as a "seller1"
    And a package exists with tracking code "LBP-20250812-SEC001" at seller location
    
    # Seller must first initiate delivery
    When I initiate delivery for the package with relay point
    Then the response status should be 201
    
    # Unauthorized user cannot scan
    When I am authenticated as a "buyer2"
    And I attempt to scan the package QR code as unauthorized user
    Then the response status should be 403
    And the response should contain error message about unauthorized access
    
    # Correct user can scan at appropriate step
    When I am authenticated as a "seller1"
    And I scan the package QR code as a "seller1" at correct step
    Then the response status should be 200
    And the package should progress normally

  @delivery @notifications @low @epic:communication
  Scenario: Delivery step notifications for stakeholders
    Given I am authenticated as a "seller1"
    And a package exists with tracking code "LBP-20250812-NOT001" 
    And notification services are enabled
    
    When the package progresses to next delivery step
    Then relevant stakeholders should be notified
    And the buyer should receive tracking update notification
    And the notification should include current status and estimated delivery

  @delivery @error-handling @medium @epic:reliability
  Scenario: Handle invalid QR code scans gracefully
    Given I am authenticated as a "seller1"
    
    When I scan an invalid QR code "INVALID-QR-CODE-123"
    Then the response status should be 400
    And the response should contain error message about invalid QR code
    
    When I scan a QR code for non-existent package "LBP-99999999-NULL"
    Then the response status should be 404
    And the response should contain error message about package not found

  @delivery @permissions @medium @epic:security
  Scenario: Role-based access control for delivery steps
    Given I am authenticated as a "relay_point_representative1"
    And a package exists with tracking code "LBP-20250812-PERM01" at my relay point
    
    When I scan the package QR code as a "relay_point_representative1"
    Then the response status should be 200
    And I should be able to process the package at my relay point
    
    When I am authenticated as a "relay_point_representative2"
    And I attempt to scan the same package QR code
    Then the response status should be 403
    And the response should indicate insufficient permissions for this relay point