const express = require('express');
const cors = require('cors');
// var jwt = require('jsonwebtoken');
const app = express();
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const port = process.env.PORT || 3000;


//5jfOAcoKfnEsiFLy
//knowledge-hunt
app.use(cors());
app.use(express.json());


const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.mvmw6z5.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

// const verifyJWT = (req, res, next) => {
//     const authHeader = req.headers.authorization;
//     if (!authHeader) return res.status(401).send({ message: 'Unauthorized' });

//     const token = authHeader.split(' ')[1];

//     jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
//         if (err) return res.status(403).send({ message: 'Forbidden' });

//         //  Attach decoded email to request
//         req.tokenEmail = decoded.email;

//         next();
//     });
// };

async function run() {
  try {

    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    const knowledgeCollection = client.db('knowledgeDB').collection('articles');
    const commentsCollection = client.db('knowledgeDB').collection('postComment');

      //middleware
        // app.post('/jwt', (req, res) => {
        //     const user = { email: req.body.email };


        //     console.log("Creating JWT for:", user);

        //     const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, {
        //         expiresIn: '7d',
        //     });

        //     res.json({token,  message: 'ai nao token' });
        // });

    app.post('/articles', async (req, res) => {
      try {
        const newArticle = req.body;
        const result = await knowledgeCollection.insertOne(newArticle);
        res.status(201).send({ ...newArticle, _id: result.insertedId });
      } catch (error) {
        res.status(500).send({ error: 'Failed to add article' });
      }
    });


    // Get top 6 articles or filter by category
    app.get('/articles', async (req, res) => {
      try {

        const { category } = req.query;
        const query = category ? { category } : {};
        const cursor = knowledgeCollection.find(query);
        if (!category) cursor.limit(6);
        const result = await cursor.toArray();
        res.send(result);
      } catch (error) {
        res.status(500).send({ message: 'Failed to get top recipes', error });
      }
    });

    //myarticles



    app.get('/myArticles', async (req, res) => {
      // const headers =req.headers
      // console.log(headers)
      //  const decodedEmail = req.tokenEmail;
       const { authorEmail } = req.query;

      // console.log('Decoded email:', decodedEmail);
      // console.log('Query authorEmail:', authorEmail);

      // if (!authorEmail) {
      //   return res.status(400).send({ message: 'Missing email' });
      // }

      // if (decodedEmail.trim().toLowerCase() !== authorEmail.trim().toLowerCase()) {
      //     return res.status(403).send({ message: 'Forbidden: email mismatch' });
      // }

      const result = await knowledgeCollection
        .find({ authorEmail: authorEmail })
        .toArray();

      res.send(result);
    });

      //delete
    app.delete('/articles/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const result = await knowledgeCollection.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 1) {
      res.send({ deletedCount: 1 });
    } else {
      res.status(404).send({ message: 'Article not found' });
    }
  } catch (error) {
    res.status(500).send({ message: 'Failed to delete article', error });
  }
});
//update
app.put('/articles/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const updatedArticle = req.body;

    const result = await knowledgeCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updatedArticle }
    );

    if (result.modifiedCount > 0) {
      res.send({ message: 'Article updated successfully' });
    } else {
      res.status(404).send({ message: 'Article not found or no changes made' });
    }
  } catch (error) {
    res.status(500).send({ message: 'Failed to update article', error });
  }
});




    // Get all articles or filter by category
    app.get('/allArticles', async (req, res) => {
      try {
        const { category } = req.query;
        const query = category ? { category } : {};
        const result = await knowledgeCollection.find(query).toArray();
        res.send(result);
      } catch (error) {
        res.status(500).send({ message: 'Server error', error });
      }
    });

    // Get single article by ID
    app.get('/articles/:id', async (req, res) => {
      try {
        const id = req.params.id;
        const article = await knowledgeCollection.findOne({ _id: new ObjectId(id) });
        res.send(article);
      } catch (error) {
        res.status(500).send({ message: 'Error fetching article', error });
      }
    });

    app.patch('/articles/:id/like', async (req, res) => {
      const { id } = req.params;
      const { userId } = req.body;

      try {
        const article = await knowledgeCollection.findOne({ _id: new ObjectId(id) });
        if (!article) return res.status(404).send({ message: 'Article not found' });

        const alreadyLiked = article.likedBy.includes(userId);
        const update = alreadyLiked
          ? { $pull: { likedBy: userId }, $inc: { likes: -1 } }
          : { $addToSet: { likedBy: userId }, $inc: { likes: 1 } };

        await knowledgeCollection.updateOne({ _id: new ObjectId(id) }, update);

        const updated = await knowledgeCollection.findOne({ _id: new ObjectId(id) });
        res.send(updated);
      } catch (err) {
        res.status(500).send({ error: 'Failed to update likes' });
      }
    });

    // Get comments by articleId
    app.get('/comments/:articleId', async (req, res) => {
      try {
        const articleId = req.params.articleId;
        const comments = await commentsCollection.find({ article_id: articleId }).toArray();
        res.send(comments);
      } catch (error) {
        res.status(500).send({ error: 'Failed to fetch comments' });
      }
    });

    // Post a new comment
    app.post('/comments', async (req, res) => {
      try {
        const newComment = { ...req.body, createdAt: new Date() };
        const result = await commentsCollection.insertOne(newComment);
        res.status(201).send({ ...newComment, _id: result.insertedId });
      } catch (error) {
        res.status(500).send({ error: 'Failed to add comment' });
      }
    });

    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    //await client.close();
  }
}
run().catch(console.dir);




app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});


