# BookSwap - Database schema / ER diagram

```mermaid
erDiagram
    USER ||--o{ BOOK : "lists (owner)"
    USER ||--o{ REQUEST : "sends (requester)"
    USER ||--o{ REQUEST : "receives (owner)"
    BOOK ||--o{ REQUEST : "has"
    USER ||--o{ WISHLIST : "wants"
    USER ||--o{ ALERT : "gets"
    BOOK ||--o{ ALERT : "triggers"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt hash, select:false"
        string role "student | admin"
        string branch "CSE ECE ME CE EE IT"
        number semester "1-8"
        string college
        string refreshTokenHash "sha256, select:false"
        boolean isBlocked
        date createdAt
    }
    BOOK {
        ObjectId _id PK
        string title "text index"
        string author "text index"
        string branch "compound index"
        number semester "compound index"
        string condition "New Good Fair Poor"
        string listingType "sell | exchange"
        number price "required if sell"
        string exchangeFor "required if exchange"
        string description
        string imageUrl
        ObjectId owner FK
        string status "available | reserved | sold"
        date createdAt
    }
    REQUEST {
        ObjectId _id PK
        ObjectId book FK
        ObjectId requester FK
        ObjectId owner FK
        string message
        string status "pending accepted rejected cancelled"
        date createdAt
    }
    WISHLIST {
        ObjectId _id PK
        ObjectId user FK
        string wantedTitle "keyword, unique with user"
        string branch "optional"
        number semester "optional"
    }
    ALERT {
        ObjectId _id PK
        ObjectId user FK
        ObjectId book FK
        string type "wishlist_match request_received ..."
        string message
        boolean isRead
        date createdAt
    }
```

## Indexes

| Collection | Index | Purpose |
|---|---|---|
| User | `email` unique | no duplicate accounts |
| Book | `{ title: 'text', author: 'text' }` | text search |
| Book | `{ branch: 1, semester: 1 }` | "Books for my semester" and browse filters |
| Book | `{ owner: 1, createdAt: -1 }` | my listings |
| Book | `{ status: 1, createdAt: -1 }` | newest available books |
| Request | `{ book: 1, requester: 1 }` unique, partial (`status: 'pending'`) | one pending request per user per book |
| Request | `{ owner: 1, status: 1 }`, `{ requester: 1, createdAt: -1 }` | dashboard tabs |
| Wishlist | `{ user: 1, wantedTitle: 1 }` unique | no duplicate wishlist entries |
| Alert | `{ user: 1, isRead: 1, createdAt: -1 }` | notification bell |
