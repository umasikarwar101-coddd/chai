import {verifyJWT} from "../middlewares/auth.middleware.js"
import {upload} from "../middlewares/multer.middleware.js"
import {Router} from "express";
import{
    toggledVideoLike,
    toggledCommentLike,
    getLikedVideos,
} from "../controllers/like.controller.js"

const router=Router();
router.use(verifyJWT);

router.route("/toggle/v/:videoId").post(toggledVideoLike)
router.route("/toggle/c/:commentId").post(toggledCommentLike)
router.route("/videos").post(getLikedVideos)

export default router