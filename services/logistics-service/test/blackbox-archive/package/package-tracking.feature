@package @tracking @customer-experience
Feature: Real-time Package Tracking for Customers
  As a customer buying products online
  I want to track my package in real-time throughout the delivery process
  So that I know exactly where my package is and when it will arrive

  Background:
    Given the logistics service is available
    And relay point test data is seeded

  @tracking-status @customer-journey
  Scenario: Customer can view current package status and progress
    Given I am authenticated as a "buyer1"
    And a relay point is available for testing
    And a package exists with tracking code "LBP-12345678-ABC123" and status "CREATED"
    When I call GET "/packages/{trackingCode}/tracking"
    Then the response status should be 200
    And the response should have field "trackingCode"
    And the response should have field "currentStatus" with value "CREATED"
    And the response should have field "events" as an array
    And the events should show clear step information for customer
    And the estimated delivery date should be provided

  @tracking-status @in-transit
  Scenario: Track in-transit package progress for transporter
    Given I am authenticated as a "transporter1"
    And a relay point is available for testing
    And a package exists with tracking code "LBP-98765432-XYZ789" and status "IN_TRANSIT"
    When I call GET "/packages/{trackingCode}/tracking"
    Then the response status should be 200
    And the response field "currentStatus" should be "IN_TRANSIT"
    And the response should have field "events" as an array
    And the current step should show where the package is now
    And the previous steps should show as completed
    And the next steps should show as pending
    And the progress percentage should reflect delivery advancement

  @tracking-events @history
  Scenario: View complete tracking event history for package
    Given I am authenticated as a "buyer1"
    And a relay point is available for testing
    And a package exists with ID "pkg-events-001" and status "OUT_FOR_DELIVERY"
    When I call GET "/packages/{trackingCode}/tracking"
    Then the response status should be 200
    And the response should have field "events" as an array
    And the events should be derived from LinkedList progression
    And each step should have timestamp, status, and handler information
    And the events should show complete status progression
    And the most recent event should match the current package status

  @tracking-performance @user-experience
  Scenario: Fast tracking response for good user experience
    Given I am authenticated as a "buyer1"
    And a relay point is available for testing
    And a package exists with tracking code "LBP-11111111-PERF01" and status "IN_TRANSIT"
    And the delivery has multiple stops along the route
    When I call GET "/packages/{trackingCode}/tracking"
    Then the response status should be 200
    And the response time should be under 200ms
    And all delivery steps should be included in the tracking data
    And the information should be easy to understand for customers

  @tracking-visibility @multi-actor
  Scenario: Different actors see appropriate tracking information
    Given I am authenticated as a "buyer1"
    And a relay point is available for testing
    And a package exists with tracking code "LBP-22222222-VIS01" and status "AT_RELAY_POINT"
    When I call GET "/packages/{trackingCode}/tracking"
    Then the response status should be 200
    And the tracking information should be filtered for buyer visibility
    And sensitive step details should be appropriately masked
    And the buyer should see their relevant steps clearly
    And estimated delivery should be calculated from remaining steps

  @tracking-real-time @step-updates
  Scenario: Real-time tracking updates as steps progress
    Given I am authenticated as a "transporter1"
    And a relay point is available for testing
    And a package exists with tracking code "LBP-33333333-RT001" and status "READY_FOR_PICKUP"
    When I progress the package to the next step
    And I call GET "/packages/{trackingCode}/tracking"
    Then the response status should be 200
    And the tracking should reflect the immediate step progression
    And the current step should be updated to the new position
    And the progress percentage should increase accordingly
    And the estimated delivery should be recalculated

  @tracking-delivery-route @complete
  Scenario: Comprehensive delivery route tracking via LinkedList
    Given I am authenticated as a "seller1"
    And a relay point is available for testing
    And a package exists with tracking code "LBP-44444444-ROUTE1" and status "IN_TRANSIT"
    When I call GET "/packages/{trackingCode}/tracking"
    Then the response status should be 200
    And the response should have field "events" as an array
    And the events should represent the complete LinkedList chain
    And each event should have position, status, and handler information
    And the events should show pickup, transit, and delivery steps
    And progress indicators should be accurate

  @tracking-estimation @linked-steps
  Scenario: Delivery estimation based on LinkedList step progression
    Given I am authenticated as a "buyer1"
    And a relay point is available for testing
    And a package exists with tracking code "LBP-55555555-EST01" and status "IN_TRANSIT"
    And step 3 out of 5 is currently active
    When I call GET "/packages/{trackingCode}/tracking"
    Then the response status should be 200
    And the response should have field "estimatedDelivery" as a date
    And the estimation should account for remaining LinkedList steps
    And the progress should show 60% completion
    And the remaining steps should influence delivery time calculation

  @tracking-error-handling @missing-steps
  Scenario: Handle tracking requests for packages with incomplete step chains
    Given I am authenticated as a "admin"
    And a relay point is available for testing
    And a package exists with tracking code "LBP-66666666-ERR01" and status "CREATED"
    And the delivery has incomplete LinkedList chain
    When I call GET "/packages/{trackingCode}/tracking"
    Then the response status should be 200
    And the response should indicate incomplete tracking information
    And appropriate warnings should be included
    And available step information should still be displayed
    And suggestions for resolving the issue should be provided

  @tracking-historical @step-timeline
  Scenario: Historical tracking timeline from LinkedList step progression
    Given I am authenticated as a "seller1"
    And a relay point is available for testing
    And a package exists with tracking code "LBP-77777777-HIST01" and status "DELIVERED"
    When I call GET "/packages/{trackingCode}/tracking"
    Then the response status should be 200
    And the response should have field "events" as an array
    And the events should show complete step progression chronologically
    And each event should include step details and timestamps
    And the events should be derived from LinkedList step completion times
    And the delivery journey should be clearly visualized