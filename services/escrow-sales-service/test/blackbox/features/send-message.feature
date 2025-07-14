Feature: Send Message in Conversation
  En tant qu'utilisateur authentifié
  Je veux pouvoir envoyer un message dans une conversation
  Pour communiquer avec l'autre partie

  Background:
    Given I ensure a "seller1" is authenticated for testing
    And I ensure a "buyer2" is authenticated for testing

  @message @critical
  Scenario: Send message successfully in active conversation
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Initial message"
    When I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Hello, I would like to discuss the price"
    }
    """
    Then the response status should be 201
    And the response should have field "messageId"
    And the response should have field "conversationId"
    And the response should have field "senderId"
    And the response field "senderId" should be "my_user_id"

  @message @validation
  Scenario: Cannot send message with empty content
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Initial message"
    When I POST to messages endpoint with empty message payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": ""
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @message @validation  
  Scenario: Cannot send message without conversation ID
    Given I am authenticated as a "buyer1"
    When I POST to messages endpoint with missing conversationId payload:
    """
    {
      "message": "Hello, I would like to discuss the price"
    }
    """
    Then the response status should be 400
    And the response should have field "message"

  @message @authorization
  Scenario: Cannot send message without authentication
    When I POST to messages endpoint without authentication with payload:
    """
    {
      "conversationId": "some_conversation_id",
      "message": "Hello, I would like to discuss the price"
    }
    """
    Then the response status should be 401

  @message @authorization
  Scenario: Cannot send message in conversation I don't participate in
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Initial message"
    And I am authenticated as a "buyer2"
    When I POST to messages endpoint with other user conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Hello, I would like to discuss the price"
    }
    """
    Then the response status should be 403
    And the response should have field "message"

  @message @not-found
  Scenario: Cannot send message to non-existent conversation
    Given I am authenticated as a "buyer1"
    When I POST to messages endpoint with non-existent conversation payload:
    """
    {
      "conversationId": "non_existent_conversation",
      "message": "Hello, I would like to discuss the price"
    }
    """
    Then the response status should be 404
    And the response should have field "message"

  @message @exchange @critical
  Scenario: Multiple message exchange between buyer and seller
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Hello, I'm interested in your product"
    When I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "What's the best price you can offer?"
    }
    """
    Then the response status should be 201
    And the response should have field "messageId"
    When I am authenticated as a "seller1"
    And I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Thanks for your interest! I can offer 15000 FCFA"
    }
    """
    Then the response status should be 201
    And the response should have field "messageId"
    When I am authenticated as a "buyer1"
    And I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "That sounds good, when can we meet?"
    }
    """
    Then the response status should be 201