import {verifyJWT} from "../middlewares/auth.middleware.js"
import {upload} from "../middlewares/multer.middleware.js"
import {Router} from "express";
import{
    getChannelStats,
        getChannelVideos
} from "../controllers/dashboard.controller.js"

const router=Router();
router.use(verifyJWT);


router.route("/stats").get(getChannelStats)
router.route("/video").get(getChannelVideos)

export default router