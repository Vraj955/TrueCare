import express from "express";
import { chatWithBot } from "../controllers/chatController.js";

const chatRouter = express.Router();

// Public endpoint — no auth required so anyone can use the chatbot
chatRouter.post("/", chatWithBot);

export default chatRouter;
