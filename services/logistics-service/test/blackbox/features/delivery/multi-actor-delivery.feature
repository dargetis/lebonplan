@delivery @multi-actor
Feature: Multi-Actor Delivery Step Management
  As a logistics platform
  I want to support multiple actors (transporter, relay point representative) 
  To manage delivery steps with proper ownership validation

  Background:
    Given the logistics service is available
    And relay point test data is seeded

  @delivery-steps @transporter
  Scenario: Transporter adds intermediate step to delivery
    Given I am authenticated as a "transporter1"
    And a relay point is available for testing
    And a package exists with ID "pkg-uuid-123" and status "IN_TRANSIT"
    And a delivery exists for the package
    When I call POST "/deliveries/{deliveryId}/steps" with payload:
      """
      {
        "type": "INTERMEDIATE",
        "description": "Stop at distribution center",
        "customLocation": "Centre de distribution Paris Nord, 95700 Roissy-en-France"
      }
      """
    Then the response status should be 201
    And the response should have field "id"
    And the response should have field "handlerType" with value "TRANSPORTER"
    And the response should have field "description" with value "Stop at distribution center"

  @delivery-steps @relay-point
  Scenario: Relay point representative adds relay point step
    Given I am authenticated as a "relay_point_representative1"
    And a relay point is available for testing
    And a package exists with ID "pkg-uuid-456" and status "IN_TRANSIT"
    And a delivery exists for the package
    And the user manages relay point "relay-point-uuid-1"
    When I call POST "/deliveries/{deliveryId}/steps" with payload:
      """
      {
        "type": "INTERMEDIATE",
        "description": "Package available for pickup at relay point",
        "relayPointId": "relay-point-uuid-1"
      }
      """
    Then the response status should be 201
    And the response should have field "handlerType" with value "RELAY_POINT"
    And the response should have field "relayPointId" with value "relay-point-uuid-1"

  @delivery-steps @authorization
  Scenario: Unauthorized user cannot add delivery steps
    Given I am authenticated as a "buyer1"
    And a relay point is available for testing
    And a package exists with ID "pkg-uuid-789" and status "IN_TRANSIT"
    And a delivery exists for the package owned by another user
    When I call POST "/deliveries/{deliveryId}/steps" with payload:
      """
      {
        "type": "INTERMEDIATE",
        "description": "Unauthorized attempt",
        "customLocation": "Some location"
      }
      """
    Then the response status should be 403
    And the response should contain error message about insufficient permissions

  @delivery-route @visibility
  Scenario: Different actors see appropriate delivery route information
    Given I am authenticated as a "transporter1"
    And a relay point is available for testing
    And a package exists with ID "pkg-uuid-101" and status "IN_TRANSIT"
    And a delivery exists with multiple steps added by different actors
    When I call GET "/deliveries/{deliveryId}/route"
    Then the response status should be 200
    And the response should have field "steps" as an array
    And the response should have field "progressPercentage"
    And the response should have field "currentStep"
    And the steps should reflect the complete delivery route

  @delivery-steps @modification
  Scenario: Transporter modifies their own step
    Given I am authenticated as a "transporter1"
    And a relay point is available for testing
    And a package exists with ID "pkg-uuid-202" and status "IN_TRANSIT"
    And a delivery exists with a step created by the transporter
    When I call PUT "/deliveries/{deliveryId}/steps/{stepId}" with payload:
      """
      {
        "description": "Updated: Stop at regional hub",
        "customLocation": "Hub Régional Lyon, 69000 Lyon"
      }
      """
    Then the response status should be 200
    And the response should have field "description" with value "Updated: Stop at regional hub"

  @delivery-steps @deletion
  Scenario: Relay point representative removes their step
    Given I am authenticated as a "relay_point_representative1"
    And a relay point is available for testing
    And a package exists with ID "pkg-uuid-303" and status "IN_TRANSIT"
    And a delivery exists with a non-mandatory step created by the representative
    When I call DELETE "/deliveries/{deliveryId}/steps/{stepId}"
    Then the response status should be 200
    And the response should have field "success" with value "true"
    And the response should have field "message" with value "Step removed successfully"

  @delivery-steps @business-capabilities
  Scenario: Multi-role user can act with appropriate capabilities
    Given I am authenticated as a "transporter1"
    And a relay point is available for testing
    And the user is also a relay point representative for "relay-point-uuid-2"
    And a package exists with ID "pkg-uuid-404" and status "IN_TRANSIT"
    And a delivery exists for the package
    When I call POST "/deliveries/{deliveryId}/steps" with payload:
      """
      {
        "type": "INTERMEDIATE",
        "description": "Package transfer to relay point",
        "relayPointId": "relay-point-uuid-2"
      }
      """
    Then the response status should be 201
    And the response should have field "handlerType" with value "RELAY_POINT"
    And the business capabilities should include both "TRANSPORTER" and "RELAY_POINT_REPRESENTATIVE"