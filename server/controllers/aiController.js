const { GoogleGenerativeAI } = require("@google/generative-ai");
const Vehicle = require("../models/Vehicle");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

exports.vehicleAssistant = async (req, res) => {
	try {
		const {
			message,
			budget,
			category,
			brand,
			fuelType,
			condition
		} = req.body;

		if (!message || typeof message !== "string" || !message.trim()) {
			return res.status(400).json({
				success: false,
				message: "Please enter your vehicle requirement."
			});
		}

		const filter = { available: true };

		if (category) {
			filter.$or = [
				{ mainCategory: category },
				{ type: category }
			];
		}

		if (brand) {
			filter.brand = { $regex: brand, $options: "i" };
		}

		if (fuelType) {
			filter["specifications.fuelType"] = {
				$regex: fuelType,
				$options: "i"
			};
		}

		if (condition) {
			filter.condition = condition;
		}

		if (budget && Number.isFinite(Number(budget))) {
			filter.price = { $lte: Number(budget) };
		}

		const vehicles = await Vehicle.find(filter)
			.populate("showroom", "name city address phone")
			.select(
				"type mainCategory subCategory brand model year price condition specifications description showroom"
			)
			.limit(20)
			.lean();

		const vehicleData = vehicles.map((v) => ({
			id: String(v._id),
			type: v.type,
			category: v.mainCategory || v.type,
			brand: v.brand,
			model: v.model,
			year: v.year,
			price: v.price,
			condition: v.condition,
			fuelType: v.specifications?.fuelType,
			mileage: v.specifications?.mileage,
			features: v.specifications?.features,
			description: v.description,
			showroom: v.showroom?.name,
			city: v.showroom?.city
		}));

		const model = genAI.getGenerativeModel({
			model: "gemini-2.5-flash"
		});

		const prompt = `
You are AUTONERVES AI Vehicle Assistant.

Answer the user's vehicle-related question clearly and helpfully.

IMPORTANT RULES:
1. Recommend vehicles ONLY from the supplied database list.
2. Never invent vehicle names, prices, specifications or availability.
3. Explain why each recommended vehicle matches the user's needs.
4. If no matching vehicles exist, clearly say no matching listings were found.
5. Treat database vehicle information as the source of truth.
6. If a detail is missing, say it is not available.

User requirement:
${message.trim()}

Matching filters:
${JSON.stringify({ budget, category, brand, fuelType, condition })}

Available database vehicles:
${JSON.stringify(vehicleData)}
`;

		const result = await model.generateContent(prompt);
		const response = result.response.text();

		return res.json({
			success: true,
			answer: response,
			vehicles,
			totalMatches: vehicles.length
		});

	} catch (error) {
		console.error("AI Vehicle Assistant Error:", error.message);

		return res.status(500).json({
			success: false,
			message: "AI Assistant is temporarily unavailable."
		});
	}
};
