import {verifyJWT} from "../middlewares/auth.middleware.js"
import {upload} from "../middlewares/multer.middleware.js"

import {Router} from "express";
import{
    deleteTweet,
    createTweet,
    getUserTweets,
    updateTweet,
} from "../controllers/tweet.controller.js"

const router=Router();
router.use(verifyJWT)

router.route("/").post(verifyJWT,createTweet)
router.route("/user/:userId").get(getUserTweets)
router.route("/:tweetId").patch(updateTweet).delete(deleteTweet);


export default router