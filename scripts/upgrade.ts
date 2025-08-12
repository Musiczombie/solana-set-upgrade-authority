import { bs58 } from "@coral-xyz/anchor/dist/cjs/utils/bytes";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
  TransactionInstruction,
  SYSVAR_RENT_PUBKEY,
} from "@solana/web3.js";
import fs from "fs";

const BPF_LOADER_UPGRADEABLE_PROGRAM_ID = new PublicKey(
  "BPFLoaderUpgradeab1e11111111111111111111111"
);

async function upgradeProgram({
  connection,
  payer,
  programId,
  upgradeAuthority,
  soPath,
}) {
  // 读取新合约的二进制数据
  const programData = fs.readFileSync(soPath);

  // 1. 创建 buffer 账户（存放新程序代码）
  const bufferKeypair = Keypair.generate();
  const lamports = await connection.getMinimumBalanceForRentExemption(programData.length + 1000);

  const createBufferIx = SystemProgram.createAccount({
    fromPubkey: payer.publicKey,
    newAccountPubkey: bufferKeypair.publicKey,
    lamports,
    space: programData.length + 1000, // 预留空间
    programId: BPF_LOADER_UPGRADEABLE_PROGRAM_ID,
  });

  // 2. 初始化 buffer
  const initializeBufferIx = new TransactionInstruction({
    programId: BPF_LOADER_UPGRADEABLE_PROGRAM_ID,
    keys: [
      { pubkey: bufferKeypair.publicKey, isSigner: false, isWritable: true },
      { pubkey: upgradeAuthority.publicKey, isSigner: true, isWritable: false },
      { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false },
    ],
    data: Buffer.from([0]), // InitializeBuffer 指令号 0
  });

  // 3. 写入 program 数据到 buffer （简单起见，一次性写完）
  const offsetBuf = Buffer.alloc(4);
  offsetBuf.writeUInt32LE(0, 0);

  const writeIx = new TransactionInstruction({
    programId: BPF_LOADER_UPGRADEABLE_PROGRAM_ID,
    keys: [
      { pubkey: bufferKeypair.publicKey, isSigner: false, isWritable: true },
      { pubkey: upgradeAuthority.publicKey, isSigner: true, isWritable: false },
    ],
    data: Buffer.concat([Buffer.from([1]), offsetBuf, programData]), // Write 指令号 1
  });

  // 4. 构造 programdata PDA 地址
  const [programDataAddress] = PublicKey.findProgramAddressSync(
    [programId.toBuffer()],
    BPF_LOADER_UPGRADEABLE_PROGRAM_ID
  );

  // 5. Upgrade 指令，将程序升级
  const upgradeIx = new TransactionInstruction({
    programId: BPF_LOADER_UPGRADEABLE_PROGRAM_ID,
    keys: [
      { pubkey: programDataAddress, isSigner: false, isWritable: true },
      { pubkey: programId, isSigner: false, isWritable: true },
      { pubkey: bufferKeypair.publicKey, isSigner: false, isWritable: true },
      { pubkey: payer.publicKey, isSigner: true, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: upgradeAuthority.publicKey, isSigner: true, isWritable: false },
      { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false },
    ],
    data: Buffer.from([3]), // Upgrade 指令号 3
  });

  // 6. 发送交易：创建 buffer + 初始化 buffer
  let tx = new Transaction().add(createBufferIx, initializeBufferIx);
  await sendAndConfirmTransaction(connection, tx, [payer, bufferKeypair]);

  // 7. 发送写数据交易（如果程序大，需要分多笔写）
  tx = new Transaction().add(writeIx);
  await sendAndConfirmTransaction(connection, tx, [payer, upgradeAuthority]);

  // 8. 发送升级交易
  tx = new Transaction().add(upgradeIx);
  await sendAndConfirmTransaction(connection, tx, [payer, upgradeAuthority]);

  console.log("Program upgraded successfully");
}

// 调用示例
(async () => {
  console.log(Keypair.generate().publicKey.toBase58())

  return
  const connection = new Connection("https://api.devnet.solana.com", "confirmed");
  const payer = Keypair.fromSecretKey(bs58.decode(""));
  const upgradeAuthority = Keypair.fromSecretKey(bs58.decode(""));
  const programId = new PublicKey("你的程序ID");
  const soPath = "./target/deploy/your_program.so";

  await upgradeProgram({ connection, payer, programId, upgradeAuthority, soPath });
})();
