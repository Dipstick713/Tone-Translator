# Tone Translator Chat

A real-time WebSocket chat application that allows two people to communicate with tone tagging (professional or casual) and exports chat sessions as JSON files.

## Features

- **Real-time Communication**: WebSocket-based chat for instant messaging between two users
- **Tone Tagging**: Chat initiator can tag the conversation as "professional" or "casual"
- **Chat Export**: Automatically generates JSON files containing the complete chat history with tone metadata
- **Simple Interface**: Clean, user-friendly web interface

## Project Structure

```
├── src/                 # Server-side TypeScript code
├── public/              # Client-side HTML, CSS, and JavaScript
├── chats/               # Generated JSON chat files
├── package.json         # Project dependencies and scripts
├── tsconfig.json        # TypeScript configuration
└── README.md           # This file
```

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Tone-Translator
```

2. Install dependencies:
```bash
npm install
```

## Development

1. Start the development server:
```bash
npm run dev
```

2. Open your browser and navigate to `http://localhost:3000`

## Production

1. Build the project:
```bash
npm run build
```

2. Start the production server:
```bash
npm start
```

## How to Use

1. Open the application in your browser
2. The first user to connect can initiate a chat and select the tone (professional or casual)
3. Share the chat room with another person
4. Start chatting in real-time
5. When the chat ends, a JSON file will be generated in the `chats/` folder with the complete conversation and tone metadata

## Chat JSON Format

```json
{
  "chatId": "unique-chat-id",
  "tone": "professional",
  "participants": ["user1", "user2"],
  "messages": [
    {
      "id": "message-id",
      "sender": "user1",
      "content": "Hello!",
      "timestamp": "2025-09-13T10:30:00.000Z"
    }
  ],
  "startTime": "2025-09-13T10:30:00.000Z",
  "endTime": "2025-09-13T10:45:00.000Z"
}
```

## Technologies Used

- **Backend**: Node.js, Express.js, WebSocket (ws)
- **Frontend**: HTML5, CSS3, JavaScript
- **Language**: TypeScript
- **Data Storage**: JSON files

## License

MIT License
