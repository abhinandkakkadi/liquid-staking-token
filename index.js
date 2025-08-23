import { Keypair, PublicKey, sendAndConfirmTransaction, SystemProgram, Transaction } from "@solana/web3.js";
import {
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
} from "@solana/spl-token";
import { Connection } from "@solana/web3.js";
import bs58 from 'bs58';
import express from "express";

const wallet = Keypair.fromSecretKey(bs58.decode(process.env.PRIVATE_KEY));

const connection = new Connection(
  process.env.SOLANA_RPC, 
  "confirmed" 
);

const app = express();
app.use(express.json());

// Subscribed with helius for transfer to this wallet
app.post("/helius", async (req, res) => {
  const tx = req.body[0];
  const firstNativeTransfer = tx?.nativeTransfers?.[0]
  const { amount, fromUserAccount } = firstNativeTransfer
  const fromWalletAddress = new PublicKey(fromUserAccount)
  const mintAddress = new PublicKey(process.env.MINT_ACCOUNT_ADDRESS)

  const associatedToken = getAssociatedTokenAddressSync(
    mintAddress,
    fromWalletAddress,
    false,
    TOKEN_2022_PROGRAM_ID
  );

  const ataCreationTransaction = new Transaction().add(
    createAssociatedTokenAccountInstruction(
      wallet.publicKey,
      associatedToken,
      fromWalletAddress,
      mintAddress,
      TOKEN_2022_PROGRAM_ID
    )
  );

  await sendAndConfirmTransaction(connection, ataCreationTransaction, [wallet])

  const mintTransaction = new Transaction().add(
    createMintToInstruction(
      mintAddress,
      associatedToken,
      wallet.publicKey,
      amount,
      [],
      TOKEN_2022_PROGRAM_ID
    )
  );

  const transactionHash = await sendAndConfirmTransaction(connection, mintTransaction, [wallet])

  res.json({ transactionHash:transactionHash  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${process.env.PORT}`);
});
