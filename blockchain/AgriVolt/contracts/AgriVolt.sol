// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract AgriVoltChain {
    enum Stage { Farm, Transport, Storage, Retail, Sold }

    struct Product {
        uint256 id;
        string name;
        uint256 price;
        uint256 quantity;
        string location;
        address payable farmer;
        address currentOwner;
        Stage stage;
        bool isActive;
    }

    uint256 public productCount = 0;
    mapping(uint256 => Product) public products;
    
    event ProductAdded(uint256 id, string name, uint256 price, address farmer);
    event StageUpdated(uint256 id, Stage stage);
    event ProductPurchased(uint256 id, address buyer);

    modifier onlyFarmer(uint256 _id) {
        require(msg.sender == products[_id].farmer, "Only farmer can perform this action");
        _;
    }

    modifier onlyCurrentOwner(uint256 _id) {
        require(msg.sender == products[_id].currentOwner, "Only current owner can perform this action");
        _;
    }

    function addProduct(string memory _name, uint256 _price, uint256 _quantity, string memory _location) public {
        productCount++;
        products[productCount] = Product(
            productCount, _name, _price, _quantity, _location, payable(msg.sender), msg.sender, Stage.Farm, true
        );
        emit ProductAdded(productCount, _name, _price, msg.sender);
    }

    function updateStage(uint256 _id, Stage _stage) public onlyCurrentOwner(_id) {
        require(products[_id].isActive, "Product not active");
        products[_id].stage = _stage;
        emit StageUpdated(_id, _stage);
    }

    function purchaseProduct(uint256 _id) public payable {
        Product storage prod = products[_id];
        require(prod.isActive, "Product not available");
        require(msg.value >= prod.price, "Insufficient payment");
        require(prod.stage != Stage.Sold, "Product already sold");

        (bool success, ) = prod.farmer.call{value: msg.value}("");
        require(success, "Transfer failed");
        prod.currentOwner = msg.sender;
        prod.stage = Stage.Sold;
        prod.isActive = false;

        emit ProductPurchased(_id, msg.sender);
    }

    function getProduct(uint256 _id) public view returns (Product memory) {
        return products[_id];
    }
}
