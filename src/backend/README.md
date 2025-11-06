# Backend

Node.js API for UniXchange

## Setup

Just ran `npm init -y` and installed TypeScript stuff.

## What's here

```
backend/
├── src/               
│   ├── controllers/   
│   ├── services/      
│   ├── models/        
│   ├── middleware/    
│   ├── routes/        
│   ├── utils/         
│   ├── config/        
│   ├── websocket/     
│   └── validators/    
└── tests/            
```

## Running it

```bash
npm run dev      # development with nodemon
npm run build    # compile TypeScript
npm start        # run compiled code
```

## Database stuff

```bash
npx prisma migrate dev --name migration_name  # create & run migration
npx prisma studio                              # open database GUI
npx prisma generate                            # regenerate Prisma client
```

## Tech

- TypeScript
- Node.js
- Will add Express, Prisma, Socket.IO, etc. later
