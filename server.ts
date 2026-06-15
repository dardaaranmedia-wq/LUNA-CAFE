import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { eq, and } from "drizzle-orm";

import { db } from "./src/db/index.ts";
import { 
  dbUsers, 
  dbCategories, 
  dbProducts, 
  dbTables, 
  dbOrders, 
  dbOrderItems, 
  dbNotifications, 
  dbSystemSettings 
} from "./src/db/schema.ts";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API Routes for Persisting POS Data directly in Cloud SQL ---

  // 1. Settings
  app.get("/api/settings", async (req, res) => {
    try {
      const result = await db.select().from(dbSystemSettings);
      if (result.length === 0) {
        // Create default settings row
        const newSettings = await db.insert(dbSystemSettings).values({
          vatPercentage: 5,
          restaurantName: "LUNA CAFÈ",
          address: "Mogadishu, Somalia",
          phone: "+252 61 123456",
          email: "hello@lunacafe.so",
          welcomeMessage: "Welcome to Luna Cafe!",
          appreciationMessage: "Thank you for dining with us!",
          serviceChargePercentage: 0,
          printerPaperWidth: "80mm"
        }).returning();
        return res.json(newSettings[0]);
      }
      res.json(result[0]);
    } catch (err: any) {
      console.error("Failed to query settings:", err);
      res.status(500).json({ error: "Failed to fetch settings from Cloud SQL", details: err.message });
    }
  });

  app.post("/api/settings", async (req, res) => {
    try {
      const data = req.body;
      const existing = await db.select().from(dbSystemSettings);
      if (existing.length === 0) {
        const result = await db.insert(dbSystemSettings).values(data).returning();
        res.json(result[0]);
      } else {
        const result = await db.update(dbSystemSettings)
          .set(data)
          .where(eq(dbSystemSettings.id, existing[0].id))
          .returning();
        res.json(result[0]);
      }
    } catch (err: any) {
      console.error("Failed to update settings:", err);
      res.status(500).json({ error: "Failed to write settings to Cloud SQL", details: err.message });
    }
  });

  // 2. Users / Staff Profiles
  app.get("/api/users", async (req, res) => {
    try {
      const result = await db.select().from(dbUsers);
      res.json(result);
    } catch (err: any) {
      console.error("Failed to fetch users:", err);
      res.status(500).json({ error: "Failed to fetch users", details: err.message });
    }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const user = req.body;
      if (user.id) {
        // Update user
        const result = await db.update(dbUsers)
          .set({
            name: user.name,
            role: user.role,
            pin: user.pin,
            username: user.username,
            password: user.password,
            isActive: user.isActive ?? true,
          })
          .where(eq(dbUsers.id, parseInt(user.id)))
          .returning();
        res.json(result[0]);
      } else {
        // Create user
        const result = await db.insert(dbUsers)
          .values({
            name: user.name,
            role: user.role,
            pin: user.pin,
            username: user.username,
            password: user.password,
            uid: user.uid || null,
            isActive: user.isActive ?? true,
          })
          .returning();
        res.json(result[0]);
      }
    } catch (err: any) {
      console.error("Failed to save user:", err);
      res.status(500).json({ error: "Failed to save user profile in database", details: err.message });
    }
  });

  app.delete("/api/users/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await db.delete(dbUsers).where(eq(dbUsers.id, id));
      res.json({ success: true });
    } catch (err: any) {
      console.error("Failed to delete user:", err);
      res.status(500).json({ error: "Failed to delete user", details: err.message });
    }
  });

  // 3. Categories Management
  app.get("/api/categories", async (req, res) => {
    try {
      const result = await db.select().from(dbCategories);
      res.json(result);
    } catch (err: any) {
      console.error("Failed to fetch categories:", err);
      res.status(500).json({ error: "Failed to load categories from database", details: err.message });
    }
  });

  app.post("/api/categories", async (req, res) => {
    try {
      const category = req.body;
      const existing = await db.select().from(dbCategories).where(eq(dbCategories.id, category.id));
      if (existing.length > 0) {
        const result = await db.update(dbCategories)
          .set({
            name: category.name,
            icon: category.icon,
            image: category.image || null,
          })
          .where(eq(dbCategories.id, category.id))
          .returning();
        res.json(result[0]);
      } else {
        const result = await db.insert(dbCategories)
          .values({
            id: category.id,
            name: category.name,
            icon: category.icon,
            image: category.image || null,
          })
          .returning();
        res.json(result[0]);
      }
    } catch (err: any) {
      console.error("Failed to preserve category:", err);
      res.status(500).json({ error: "Failed to save menu category", details: err.message });
    }
  });

  app.delete("/api/categories/:id", async (req, res) => {
    try {
      await db.delete(dbCategories).where(eq(dbCategories.id, req.params.id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 4. Products Management
  app.get("/api/products", async (req, res) => {
    try {
      const result = await db.select().from(dbProducts);
      res.json(result);
    } catch (err: any) {
      console.error("Failed to fetch products:", err);
      res.status(500).json({ error: "Failed to load menu products", details: err.message });
    }
  });

  app.post("/api/products", async (req, res) => {
    try {
      const product = req.body;
      const existing = await db.select().from(dbProducts).where(eq(dbProducts.id, product.id));
      if (existing.length > 0) {
        const result = await db.update(dbProducts)
          .set({
            name: product.name,
            categoryId: product.categoryId,
            price: product.price,
            available: product.available ?? true,
            image: product.image,
            isDrink: product.isDrink ?? false,
            description: product.description || null,
            isArchived: product.isArchived ?? false,
            stationId: product.stationId || null,
            createdByAdmin: product.createdByAdmin ?? false,
          })
          .where(eq(dbProducts.id, product.id))
          .returning();
        res.json(result[0]);
      } else {
        const result = await db.insert(dbProducts)
          .values({
            id: product.id,
            name: product.name,
            categoryId: product.categoryId,
            price: product.price,
            available: product.available ?? true,
            image: product.image,
            isDrink: product.isDrink ?? false,
            description: product.description || null,
            isArchived: product.isArchived ?? false,
            stationId: product.stationId || null,
            createdByAdmin: product.createdByAdmin ?? false,
          })
          .returning();
        res.json(result[0]);
      }
    } catch (err: any) {
      console.error("Failed to save product:", err);
      res.status(500).json({ error: "Failed to save product in menu", details: err.message });
    }
  });

  app.delete("/api/products/:id", async (req, res) => {
    try {
      await db.delete(dbProducts).where(eq(dbProducts.id, req.params.id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 5. Dining Tables
  app.get("/api/tables", async (req, res) => {
    try {
      const result = await db.select().from(dbTables);
      res.json(result);
    } catch (err: any) {
      console.error("Failed to query tables:", err);
      res.status(500).json({ error: "Failed to load restaurant tables", details: err.message });
    }
  });

  app.post("/api/tables", async (req, res) => {
    try {
      const t = req.body;
      const existing = await db.select().from(dbTables).where(eq(dbTables.id, t.id));
      if (existing.length > 0) {
        const result = await db.update(dbTables)
          .set({
            tableId: t.tableId,
            name: t.name,
            qrUrl: t.qrUrl,
            status: t.status ?? "available",
            assignedWaiter: t.assignedWaiter || null,
            isEnabled: t.isEnabled ?? true,
          })
          .where(eq(dbTables.id, t.id))
          .returning();
        res.json(result[0]);
      } else {
        const result = await db.insert(dbTables)
          .values({
            id: t.id,
            tableId: t.tableId,
            name: t.name,
            qrUrl: t.qrUrl,
            status: t.status ?? "available",
            assignedWaiter: t.assignedWaiter || null,
            isEnabled: t.isEnabled ?? true,
          })
          .returning();
        res.json(result[0]);
      }
    } catch (err: any) {
      console.error("Failed to preserve table:", err);
      res.status(500).json({ error: "Failed to save cafe table status", details: err.message });
    }
  });

  app.delete("/api/tables/:id", async (req, res) => {
    try {
      await db.delete(dbTables).where(eq(dbTables.id, req.params.id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // 6. Orders and Order Items
  app.get("/api/orders", async (req, res) => {
    try {
      const orders = await db.select().from(dbOrders);
      const output = [];
      for (const order of orders) {
        const items = await db.select().from(dbOrderItems).where(eq(dbOrderItems.orderId, order.id));
        output.push({
          ...order,
          items,
        });
      }
      res.json(output);
    } catch (err: any) {
      console.error("Failed to read orders:", err);
      res.status(500).json({ error: "Failed to retrieve orders", details: err.message });
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      const order = req.body;
      const { items, ...orderData } = order;

      // Upsert order
      const existing = await db.select().from(dbOrders).where(eq(dbOrders.id, order.id));
      if (existing.length > 0) {
        await db.update(dbOrders)
          .set(orderData)
          .where(eq(dbOrders.id, order.id));
      } else {
        await db.insert(dbOrders).values(orderData);
      }

      // Recreate order items securely
      await db.delete(dbOrderItems).where(eq(dbOrderItems.orderId, order.id));
      for (const item of items) {
        await db.insert(dbOrderItems).values({
          orderId: order.id,
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          notes: item.notes || null,
          isDrink: item.isDrink ?? false,
          stationId: item.stationId || null,
          printedToKitchen: item.printedToKitchen ?? false,
          printedToBar: item.printedToBar ?? false,
        });
      }

      res.json({ success: true });
    } catch (err: any) {
      console.error("Failed to store order:", err);
      res.status(500).json({ error: "Failed to persist order", details: err.message });
    }
  });

  app.put("/api/orders/:id", async (req, res) => {
    try {
      const orderId = req.params.id;
      const data = req.body;
      const { items, ...orderData } = data;

      await db.update(dbOrders).set(orderData).where(eq(dbOrders.id, orderId));

      if (items) {
        await db.delete(dbOrderItems).where(eq(dbOrderItems.orderId, orderId));
        for (const item of items) {
          await db.insert(dbOrderItems).values({
            orderId: orderId,
            productId: item.productId,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            notes: item.notes || null,
            isDrink: item.isDrink ?? false,
            stationId: item.stationId || null,
            printedToKitchen: item.printedToKitchen ?? false,
            printedToBar: item.printedToBar ?? false,
          });
        }
      }
      res.json({ success: true });
    } catch (err: any) {
      console.error("Failed to update order:", err);
      res.status(500).json({ error: "Failed to update order status", details: err.message });
    }
  });

  // 7. Notifications Alert Queue
  app.get("/api/notifications", async (req, res) => {
    try {
      const result = await db.select().from(dbNotifications);
      res.json(result);
    } catch (err: any) {
      console.error("Failed to fetch alerts:", err);
      res.status(500).json({ error: "Failed to query system alerts", details: err.message });
    }
  });

  app.post("/api/notifications", async (req, res) => {
    try {
      const n = req.body;
      const existing = await db.select().from(dbNotifications).where(eq(dbNotifications.id, n.id));
      if (existing.length > 0) {
        const result = await db.update(dbNotifications)
          .set({
            type: n.type,
            title: n.title,
            message: n.message,
            timestamp: n.timestamp,
            read: n.read ?? false,
          })
          .where(eq(dbNotifications.id, n.id))
          .returning();
        res.json(result[0]);
      } else {
        const result = await db.insert(dbNotifications).values({
          id: n.id,
          type: n.type,
          title: n.title,
          message: n.message,
          timestamp: n.timestamp,
          read: n.read ?? false,
        }).returning();
        res.json(result[0]);
      }
    } catch (err: any) {
      console.error("Failed to create notification:", err);
      res.status(500).json({ error: "Failed to post system alert", details: err.message });
    }
  });

  app.put("/api/notifications/read", async (req, res) => {
    try {
      await db.update(dbNotifications).set({ read: true });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete("/api/notifications", async (req, res) => {
    try {
      await db.delete(dbNotifications);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- End of API code section ---

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
