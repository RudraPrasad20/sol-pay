"use client";

import { Connection, PublicKey, Keypair } from "@solana/web3.js";
import {
  encodeURL,
  findReference,
  FindReferenceError,
  validateTransfer,
} from "@solana/pay";
import BigNumber from "bignumber.js";
import { useState } from "react";
import QRCode from "react-qr-code";

console.log("Connecting to the Solana network\n");

const connection = new Connection(
  process.env.NEXT_PUBLIC_RPC_URL!,
  "confirmed"
);

export default function Home() {
  const [address, setAddress] = useState<string>("");
  const [recipient, setRecipient] = useState<PublicKey | null>(null);
  const [amount, setAmount] = useState<BigNumber>(new BigNumber(1));
  const [message, setMessage] = useState<string>("Sending through Sol Pay");
  const reference = new Keypair().publicKey;
  const label = "Sol Pay Store";
  const memo = "0xRP#2122";

  const [qrCodeValue, setQrCodeValue] = useState<string>("");
  const [paymentStatus, setPaymentStatus] = useState<string>("");

  async function createPayment() {
    if (!address || !amount || !message) {
      alert("Please fill the form to generate a QR");
      return;
    }

    console.log("Creating a payment URL \n");
    const recipientPubKey = new PublicKey(address);
    setRecipient(recipientPubKey);
    const url = encodeURL({
      recipient: recipientPubKey,
      amount,
      reference,
      label,
      message,
      memo,
    });

    setQrCodeValue(url.toString());
    checkPayment();
  }

  async function checkPayment() {
    setPaymentStatus("pending");
    console.log("Searching for the payment\n");
    let signatureInfo;

    const { signature } = await new Promise<{ signature: string }>(
      (resolve, reject) => {
        const interval = setInterval(async () => {
          console.count("Checking for transaction..." + reference);
          try {
            signatureInfo = await findReference(connection, reference, {
              finality: "confirmed",
            });
            console.log(
              "\n Signature: ",
              signatureInfo.signature,
              signatureInfo
            );
            clearInterval(interval);
            resolve(signatureInfo);
          } catch (error: unknown) {
            if (!(error instanceof FindReferenceError)) {
              console.error(error);
              clearInterval(interval);
              reject(error);
            }
          }
        }, 250);
      }
    );

    setPaymentStatus("confirmed");
    console.log("Validating the payment\n");
    try {
      if (!recipient) {
        throw new Error("Recipient not set");
      }
      await validateTransfer(connection, signature, {
        recipient: recipient,
        amount,
      });

      setPaymentStatus("validated");
      console.log("Payment validated");
      return true;
    } catch (error) {
      console.error("Payment failed", error);
      return false;
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100">
      <h1 className="mb-6 text-3xl font-bold text-blue-700">
        0xRP SOL STORE DEMO
      </h1>
      <div className="w-full max-w-md p-6 mx-auto bg-white rounded-xl shadow-md">
        <div className="mb-4">
          <label className="block mb-2 text-sm font-medium text-gray-700">
            Address:
          </label>
          <input
            type="text"
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 text-sm leading-tight text-gray-700 border rounded shadow appearance-none focus:outline-none focus:shadow-outline"
          />
        </div>
        <div className="mb-4">
          <label className="block mb-2 text-sm font-medium text-gray-700">
            Amount:
          </label>
          <input
            type="number"
            onChange={(e) => setAmount(new BigNumber(e.target.value))}
            className="w-full px-3 py-2 text-sm leading-tight text-gray-700 border rounded shadow appearance-none focus:outline-none focus:shadow-outline"
          />
        </div>
        <div className="mb-4">
          <label className="block mb-2 text-sm font-medium text-gray-700">
            Message:
          </label>
          <input
            type="text"
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3 py-2 text-sm leading-tight text-gray-700 border rounded shadow appearance-none focus:outline-none focus:shadow-outline"
          />
        </div>
        <div className="flex justify-center items-center">
          <button
            className="px-4 py-2 font-bold cursor-pointer text-white bg-blue-500 rounded hover:bg-blue-700"
            onClick={createPayment}
          >
            Create QR Code
          </button>
        </div>

        <div>
          {paymentStatus === "validated" ? (
            <p className="mt-4 text-green-500 text-center">Payment Validated</p>
          ) : (
            <div className="flex justify-center mt-4">
              {qrCodeValue && <QRCode value={qrCodeValue} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
