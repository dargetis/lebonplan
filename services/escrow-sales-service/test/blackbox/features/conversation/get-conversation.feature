@get-conversation @conversation
Feature: Récupérer les détails d'une conversation
  En tant qu'utilisateur authentifié
  Je veux récupérer les détails d'une conversation
  Pour voir les messages et négociations associées

  Background:
    Given I ensure a "seller1" is authenticated for testing
    Given I ensure a "buyer1" is authenticated for testing

  @get-details @critical
  Scenario: Récupérer une conversation existante avec succès
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Hello, interested in your item"
    When I get details of current conversation
    Then the response status should be 200
    And the response should have field "conversationId"
    And the response should have field "buyerId"
    And the response should have field "sellerId"
    And the response should have field "recentMessages"

  @error @404
  Scenario: Tentative d'accès à une conversation inexistante
    Given I am authenticated as a "buyer1"
    When I get details of non-existent conversation with ID "nonexistent-conversation-id"
    Then the response status should be 404

  @error @403
  Scenario: Tentative d'accès à une conversation d'autres utilisateurs
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Buyer conversation"
    Given I am authenticated as a "buyer2"
    When I get details of current conversation
    Then the response status should be 403

  @message-count @integration
  Scenario: Verify message count increases with multiple messages
    Given I am authenticated as a "buyer1"
    And I have started a conversation with seller "seller1" with message "Initial message"
    When I get details of current conversation
    Then the response status should be 200
    And the response field "messageCount" should be "1"
    When I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Second message from buyer"
    }
    """
    And I get details of current conversation
    Then the response field "messageCount" should be "2"
    When I am authenticated as a "seller1"
    And I POST to messages endpoint with valid conversation payload:
    """
    {
      "conversationId": "my_conversation_id",
      "message": "Reply from seller"
    }
    """
    And I get details of current conversation
    Then the response field "messageCount" should be "3"