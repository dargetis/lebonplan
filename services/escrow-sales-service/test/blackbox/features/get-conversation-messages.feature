Feature: Get Conversation Messages
  En tant qu'utilisateur authentifié participant à une conversation
  Je veux pouvoir récupérer les messages de la conversation
  Pour voir l'historique des échanges

  Background:
    Given I ensure a "seller1" is authenticated for testing
    And I ensure a "buyer2" is authenticated for testing

  @message @conversation @critical
  Scenario: Get messages from conversation I participate in
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Hello seller!"
    When I get messages from current conversation
    Then the response status should be 200
    And the response should have field "messages"
    And the response should have field "pagination"
    And the response field "messages" should be an array
    And the messages array should contain at least 1 message

  @message @conversation @pagination
  Scenario: Get messages with pagination limit
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Hello seller!"
    When I get messages from current conversation with parameters "limit=5"
    Then the response status should be 200
    And the response should have field "messages"
    And the response should have field "pagination"
    And the pagination should have field "limit" with numeric value 5

  @message @conversation @validation
  Scenario: Cannot get messages with invalid limit (too high)
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Hello seller!"
    When I get messages from current conversation with parameters "limit=100"
    Then the response status should be 400
    And the response should have field "message"

  @message @conversation @validation
  Scenario: Cannot get messages with invalid limit (too low)
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Hello seller!"
    When I get messages from current conversation with parameters "limit=0"
    Then the response status should be 400
    And the response should have field "message"

  @message @conversation @validation
  Scenario: Cannot get messages with empty conversation ID
    Given I am authenticated as a "buyer1"
    When I get messages from empty conversation endpoint
    Then the response status should be 404

  @message @conversation @authorization
  Scenario: Cannot get messages without authentication
    Given I have no authentication
    When I get messages from conversation with ID "some_conversation_id"
    Then the response status should be 401

  @message @conversation @authorization
  Scenario: Cannot get messages from conversation I don't participate in
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Hello seller!"
    And I am authenticated as a "buyer2"
    When I get messages from current conversation
    Then the response status should be 403
    And the response should have field "message"

  @message @conversation @not-found
  Scenario: Cannot get messages from non-existent conversation
    Given I am authenticated as a "buyer1"
    When I get messages from conversation with ID "non_existent_conversation"
    Then the response status should be 404
    And the response should have field "message"

  @message @conversation @seller-access
  Scenario: Seller can also get messages from conversation they participate in
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Hello seller!"
    And I am authenticated as a "seller1"
    When I get messages from current conversation
    Then the response status should be 200
    And the response should have field "messages"
    And the response should have field "pagination"

  @message @pagination @integration
  Scenario: Test message pagination with multiple messages
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Message 1"
    When I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Message 2"
    }
    """
    And I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Message 3"
    }
    """
    And I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Message 4"
    }
    """
    And I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Message 5"
    }
    """
    When I get messages from current conversation with parameters "limit=3"
    Then the response status should be 200
    And the response field "messages" should be an array with 3 items
    And the pagination should have field "totalCount" with numeric value 5

  @message @ordering @validation
  Scenario: Messages appear in correct chronological order
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "First message"
    When I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Second message"
    }
    """
    And I am authenticated as a "seller1"
    And I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Third message"
    }
    """
    And I am authenticated as a "buyer1"
    And I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Fourth message"
    }
    """
    When I get messages from current conversation
    Then the response status should be 200
    And the response field "messages" should be an array with 4 items
    And the messages should be in chronological order