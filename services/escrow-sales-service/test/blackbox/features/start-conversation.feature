@start-conversation @conversation
Feature: Start Conversation
  As a buyer
  I want to start a conversation with a seller
  So that I can discuss about a product

  Background:
    Given I ensure a "seller1" is authenticated for testing

  @basic-start @critical
  Scenario: Successfully start new conversation with seller
    Given I am authenticated as a "buyer1"
    When I POST to "/v1/conversations" with payload:
    """
    {
      "sellerId": "seller1"
    }
    """
    Then the response status should be 201
    And the response should have field "conversationId"
    And the response should have field "buyerId" 
    And the response should have field "sellerId"
    And the response should have field "isExisting"
    And the response should have field "message"

  @email-auth @integration
  Scenario: Successfully start conversation with specific buyer email
    Given I am authenticated as a "buyer1@lebonplan.cm"
    When I POST to "/v1/conversations" with payload:
    """
    {
      "sellerId": "seller1"
    }
    """
    Then the response status should be 201
    And the response should have field "conversationId"
    And the response should have field "buyerId" 
    And the response should have field "sellerId"
    And the response should have field "isExisting"

  @initial-message @integration
  Scenario: Successfully start conversation with initial message
    Given I am authenticated as a "buyer1"
    When I POST to "/v1/conversations" with payload:
    """
    {
      "sellerId": "seller1",
      "initialMessage": "Hello seller, I'm interested in your product"
    }
    """
    Then the response status should be 201
    And the response should have field "conversationId"
    And the response should have field "initialMessageId"
    And the response should have field "isExisting"

  @error @409
  Scenario: Fail to start conversation with same user
    Given I am authenticated as a "buyer1"
    When I POST to "/v1/conversations" with payload:
    """
    {
      "sellerId": "my_user_id"
    }
    """
    Then the response status should be 409
    And the response should contain error about "same person"

  @error @400
  Scenario: Fail with invalid sellerId
    Given I am authenticated as a "buyer1"
    When I POST to "/v1/conversations" with payload:
    """
    {
      "sellerId": ""
    }
    """
    Then the response status should be 400

  @error @400
  Scenario: Fail with missing sellerId
    Given I am authenticated as a "buyer1"
    When I POST to "/v1/conversations" with payload:
    """
    {}
    """
    Then the response status should be 400

  @error @401
  Scenario: Fail without authentication
    Given I have no authentication
    When I POST to "/v1/conversations" with payload:
    """
    {
      "sellerId": "seller1"
    }
    """
    Then the response status should be 401