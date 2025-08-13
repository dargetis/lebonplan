Feature: Delivery Step Lifecycle Management with Business Rules
  As a logistics platform, I want to enforce business rules for adding/removing delivery steps
  So that the delivery integrity is maintained and completed steps cannot be altered

  Background:
    Given I ensure a "transporter1" is authenticated for testing
    And relay point test data is seeded
    And a relay point is available for testing

  @delivery-steps @business-rules @critical
  Scenario: Cannot remove or modify completed delivery steps
    Given I am authenticated as a "transporter1"
    And a package exists with tracking code "LBP-RULES-001" and status "IN_TRANSIT"
    And a delivery exists with step "step-uuid-001" already completed
    
    When I call DELETE "/deliveries/{deliveryId}/steps/step-uuid-001"
    Then the response status should be 400
    And the response should contain error message "Cannot remove completed step"
    
    When I call PUT "/deliveries/{deliveryId}/steps/step-uuid-001" with payload:
      """
      {
        "description": "Trying to modify completed step"
      }
      """
    Then the response status should be 400
    And the response should contain error message "Cannot modify completed step"

  @delivery-steps @business-rules @critical
  Scenario: Cannot remove or modify step currently in progress
    Given I am authenticated as a "transporter1"
    And a package exists with tracking code "LBP-RULES-002" and status "IN_TRANSIT"
    And a delivery exists with step "step-uuid-002" currently active
    
    When I call DELETE "/deliveries/{deliveryId}/steps/step-uuid-002"
    Then the response status should be 400
    And the response should contain error message "Cannot remove active step"

  @delivery-steps @business-rules @medium
  Scenario: Can only remove pending (future) steps
    Given I am authenticated as a "transporter1"
    And a package exists with tracking code "LBP-RULES-003" and status "IN_TRANSIT"
    And a delivery exists with step "step-uuid-003" in pending status
    And the step is not mandatory
    
    When I call DELETE "/deliveries/{deliveryId}/steps/step-uuid-003"
    Then the response status should be 200
    And the response should have field "success" with value "true"
    And the response should have field "message" containing "Step removed successfully"

  @delivery-steps @business-rules @medium
  Scenario: Cannot remove mandatory delivery steps
    Given I am authenticated as a "transporter1"
    And a package exists with tracking code "LBP-RULES-004" and status "IN_TRANSIT"
    And a delivery exists with mandatory step "step-uuid-004" in pending status
    
    When I call DELETE "/deliveries/{deliveryId}/steps/step-uuid-004"
    Then the response status should be 400
    And the response should contain error message "Cannot remove mandatory step"

  @delivery-steps @insertion @medium
  Scenario: Can add intermediate step between current and next steps
    Given I am authenticated as a "transporter1"
    And a package exists with tracking code "LBP-INSERT-001" and status "IN_TRANSIT"
    And a delivery exists with current step completed and next step pending
    
    When I call POST "/deliveries/{deliveryId}/steps" with payload:
      """
      {
        "type": "INTERMEDIATE",
        "description": "Unexpected stop at sorting facility",
        "customLocation": "Centre de tri automatique, 77000 Melun",
        "insertAfterCurrentStep": true
      }
      """
    Then the response status should be 201
    And the response should have field "handlerType" with value "TRANSPORTER"
    And the new step should be inserted in the correct position
    And the delivery chain should maintain proper order

  @delivery-steps @modification @medium
  Scenario: Can modify own pending steps
    Given I am authenticated as a "transporter1"
    And a package exists with tracking code "LBP-MODIFY-001" and status "IN_TRANSIT"
    And a delivery exists with my step "step-uuid-005" in pending status
    
    When I call PUT "/deliveries/{deliveryId}/steps/step-uuid-005" with payload:
      """
      {
        "description": "Updated: Stop at regional distribution center",
        "customLocation": "Centre de distribution régional, 69000 Lyon"
      }
      """
    Then the response status should be 200
    And the response should have field "description" with value "Updated: Stop at regional distribution center"
    And the step status should remain "pending"

  @delivery-steps @ownership @medium
  Scenario: Cannot modify steps created by other actors
    Given I am authenticated as a "transporter1"
    And a package exists with tracking code "LBP-OWNER-001" and status "IN_TRANSIT"
    And a delivery exists with step "step-uuid-006" created by "relay_point_representative1"
    
    When I call PUT "/deliveries/{deliveryId}/steps/step-uuid-006" with payload:
      """
      {
        "description": "Unauthorized modification attempt"
      }
      """
    Then the response status should be 403
    And the response should contain error message "Cannot modify step created by another user"

  @delivery-steps @validation @medium
  Scenario: Adding step validates delivery chain integrity
    Given I am authenticated as a "transporter1"
    And a package exists with tracking code "LBP-VALID-001" and status "IN_TRANSIT"
    And a delivery exists with well-formed step chain
    
    When I call POST "/deliveries/{deliveryId}/steps" with payload:
      """
      {
        "type": "INTERMEDIATE",
        "description": "Valid intermediate stop",
        "customLocation": "Hub logistique Nord"
      }
      """
    Then the response status should be 201
    And the delivery chain should maintain valid LinkedList structure
    And all step references should be correctly updated

  @delivery-steps @complex-workflow @low
  Scenario: Multiple actors collaborate to modify delivery route
    Given I am authenticated as a "transporter1"
    And a package exists with tracking code "LBP-COLLAB-001" and status "IN_TRANSIT"
    And a delivery exists with basic seller-to-buyer route
    
    # Transporter adds intermediate stop
    When I call POST "/deliveries/{deliveryId}/steps" with payload:
      """
      {
        "type": "INTERMEDIATE",
        "description": "Stop at distribution center",
        "customLocation": "Centre de tri Paris Sud"
      }
      """
    Then the response status should be 201
    
    # Relay point representative adds their stop
    When I am authenticated as a "relay_point_representative1"
    And I call POST "/deliveries/{deliveryId}/steps" with payload:
      """
      {
        "type": "INTERMEDIATE",
        "description": "Package available at relay point",
        "relayPointId": "550e8400-e29b-41d4-a716-999999999901"
      }
      """
    Then the response status should be 201
    
    # Verify complete route integrity
    When I call GET "/deliveries/{deliveryId}/route"
    Then the response status should be 200
    And the response should show all steps in correct order
    And each step should have proper LinkedList references