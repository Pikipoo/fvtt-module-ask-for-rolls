# Roll Requests live in chat messages

A Roll Request is a chat message that stores its own state, and a GM client records the Responses in it. This survives reloads, disconnects, and late joins with no separate database. A player's client cannot update a GM's message, so a roll made while no GM is online is recorded when a GM reconnects.

## Considered Options

- **Socket messages with the GM's tracking in memory**: lost when the GM reloads, and messages are missed by any client that is offline. Ask A Roll v0.2.0 tracked requests this way, beside its chat card.

## Consequences

- Deleting the chat message deletes the Roll Request.
- Without a GM online, a Responder can roll but the Summary does not advance.
