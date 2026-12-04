
using System.ComponentModel.DataAnnotations;
using backend.DTOs.Food;
using backend.Services;
using Microsoft.AspNetCore.Mvc;

namespace backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class FoodController : ControllerBase
    {
        private readonly IFoodService _foodService;

        public FoodController(IFoodService foodService)
        {
            _foodService = foodService;
        }

        // GET: api/Food/suggestions?keyword=ga
        [HttpGet("suggestions")]
        public async Task<ActionResult<List<FoodDto>>> GetSuggestions(
            [FromQuery, StringLength(150)] string keyword = "")
            => Ok(await _foodService.GetSuggestionsAsync(keyword));

        // GET: api/Food/menu
        [HttpGet("menu")]
        public async Task<ActionResult<MenuResult>> GetMenu(
            [FromQuery] MenuQuery query)
            => Ok(await _foodService.GetMenuAsync(query));

        // GET: api/Food/deals
        [HttpGet("deals")]
        public async Task<ActionResult<List<FoodDto>>> GetDeals()
        {
            var deals = await _foodService.GetDealsAsync();

            return Ok(deals);
        }

        // GET: api/Food
        [HttpGet]
        public async Task<ActionResult<List<FoodDto>>> GetAllFoods()
        {
            var foods = await _foodService.GetAllFoodsAsync();

            return Ok(foods);
        }

        // GET: api/Food/1
        [HttpGet("{id:int}")]
        public async Task<ActionResult<FoodDto>> GetFoodById(int id)
        {
            var food = await _foodService.GetFoodByIdAsync(id);

            if (food == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy món ăn."
                });
            }

            return Ok(food);
        }
    }
}
